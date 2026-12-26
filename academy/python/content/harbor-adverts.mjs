// Harbor & Pine — which words waste our money? The Python side of the Finance
// mission "Should we pay for these clicks?": the mission reads three large
// searches by hand, this project reads all of them, word by word.
// Data: tools/make-advert-dataset.py. ADVERT_FIGURES is calculated again
// without Python in harbor-adverts.test.mjs.
export const ADVERT_FIGURES = Object.freeze({
  searches: 77, small: 73, smallSpent: 717.28, noOrder: 44, clicks: 4469, spent: 1337.78, orders: 105, result: 195.22,
  words: {
    how: { clicks: 300, spent: 88.86, orders: 0, expected: 7 }, plans: { clicks: 217, spent: 65.42, orders: 0, expected: 5.1 },
    bulb: { clicks: 184, spent: 55.34, orders: 0, expected: 4.3 }, repair: { clicks: 132, spent: 39.41, orders: 0, expected: 3.1 }, free: { clicks: 105, spent: 31.66, orders: 0, expected: 2.5 },
    second: { clicks: 171, spent: 51.3, orders: 1, expected: 4 }, cheap: { clicks: 167, spent: 50.17, orders: 1, expected: 3.9 },
    bedside: { clicks: 305, spent: 92.24, orders: 4, expected: 7.2 }, kids: { clicks: 53, spent: 16.2, orders: 0, expected: 1.2 }, gift: { clicks: 227, spent: 68.86, orders: 15, expected: 5.3 },
  },
  blocked: ["how", "plans", "free", "repair", "bulb"], saved: { searches: 20, clicks: 833, spent: 249.03, orders: 0 }, sum: 280.69,
});

const CONFIG = String.raw`"""What the shop knows, and what you decide. Change a value here and run again."""

LAMP_LEAVES = 14.60   # euros that one lamp leaves before the advert (24.00 - 9.40)
SMALL = 100           # a search with fewer clicks than this says little on its own
BLOCKED = []          # your decision, for example ["garden", "boat"]
`;

const LOAD = String.raw`"""Reading the file (given)."""
import csv


def load_searches(path="data/searches.csv"):
    """One dict per search: "search", "clicks", "spent" (euros) and "orders"."""
    with open(path, encoding="utf-8", newline="") as f:
        return [
            {
                "search": row["search"],
                "clicks": int(row["clicks"]),
                "spent": float(row["spent"]),
                "orders": int(row["orders"]),
            }
            for row in csv.DictReader(f)
        ]
`;

const DOCS = {
  split: `    """The set of the words of one search, in small letters.

    Everything that is not a letter or a digit separates two words:
    "Second-hand lamp, oak" -> {"second", "hand", "lamp", "oak"}.
    "lamp" and "lamps" stay two words."""`,
  totals: `    """One dict per word: what all the searches with this word cost and brought.

    rows: a list of {"search", "clicks", "spent", "orders"}

    "word"
    "searches": in how many searches the word appears
    "clicks", "spent", "orders": the totals of these searches, "spent" rounded to 2 decimals

    A word written twice in the same search counts once.
    The word that costs the most comes first. Equal: alphabetical order."""`,
  without: `    """What the shop stops paying, and what it loses, if it blocks \`words\`.

    The advert is no longer shown for a search that contains at least one of
    these words. Capitals in \`words\` do not count.

    One dict: "searches", "clicks", "spent" (rounded to 2 decimals), "orders".
    A search with two blocked words is stopped once, so it counts once."""`,
};
const HEAD = (what) => `"""Which words waste our money?${what}"""


`;
const TODO = `${HEAD(" Write the three functions;\ntests/test_words.py checks them on small examples.")}def split_words(search):
${DOCS.split}
    raise NotImplementedError


def word_totals(rows):
${DOCS.totals}
    raise NotImplementedError


def blocked(rows, words):
${DOCS.without}
    raise NotImplementedError
`;
const MODEL = `${HEAD(" (Model version.)")}def split_words(search):
${DOCS.split}
    text = "".join(c if c.isalnum() else " " for c in search.lower())
    return set(text.split())


def add(rows):
    """The totals of some searches."""
    return {
        "searches": len(rows),
        "clicks": sum(row["clicks"] for row in rows),
        "spent": round(sum(row["spent"] for row in rows), 2),
        "orders": sum(row["orders"] for row in rows),
    }


def word_totals(rows):
${DOCS.totals}
    with_word = {}
    for row in rows:
        for word in split_words(row["search"]):
            with_word.setdefault(word, []).append(row)
    result = [{"word": word, **add(some)} for word, some in with_word.items()]
    return sorted(result, key=lambda t: (-t["spent"], t["word"]))


def blocked(rows, words):
${DOCS.without}
    words = {word.lower() for word in words}
    return add([row for row in rows if split_words(row["search"]) & words])
`;

const MAIN = String.raw`"""Harbor & Pine: which words waste our money?

Run from the project folder: python main.py   (outputs/words.json is written)
"""
import json
import os

from adverts.load import load_searches
from adverts.words import blocked, word_totals
from config import BLOCKED, LAMP_LEAVES, SMALL


def result(t):
    """What is left after the clicks, in euros."""
    return t["orders"] * LAMP_LEAVES - t["spent"]


def main():
    rows = load_searches()
    clicks, spent = sum(r["clicks"] for r in rows), sum(r["spent"] for r in rows)
    orders = sum(r["orders"] for r in rows)
    small = [r for r in rows if r["clicks"] < SMALL]
    print(f"{len(rows)} searches, {clicks} clicks, {spent:.2f} € paid, {orders} orders.")
    print(f"The advert leaves {orders * LAMP_LEAVES - spent:.2f} €.")
    print(f"{len(small)} searches have fewer than {SMALL} clicks. Together, they cost {sum(r['spent'] for r in small):.2f} €.")

    # "expected": the orders that these clicks would bring if they bought like
    # the others. Zero order says something only when we expected several.
    words = word_totals(rows)
    for t in words:
        t["result"] = round(result(t), 2)
        t["expected"] = round(t["clicks"] * orders / clicks, 1)
    line = "  {word:<12} {searches:>3} searches {clicks:>5} clicks {spent:>8.2f} € {orders:>4} orders, {expected:>5.1f} expected  result {result:>8.2f} €"
    print()
    print("The words that lose the most:")
    for t in sorted(words, key=lambda t: t["result"])[:24]:
        print(line.format(**t))
    print()
    print("The words that bring the most:")
    for t in sorted(words, key=lambda t: -t["result"])[:8]:
        print(line.format(**t))

    print()
    if BLOCKED:
        out = blocked(rows, BLOCKED)
        print("Without the searches that contain:", ", ".join(BLOCKED))
        print(f"  {out['searches']} searches stopped, {out['spent']:.2f} € not paid, {out['orders']} orders lost.")
        print(f"  The advert would have left {orders * LAMP_LEAVES - spent - result(out):.2f} €.")
    else:
        print("BLOCKED is empty in config.py: write the words that you want to stop, and run again.")

    os.makedirs("outputs", exist_ok=True)
    with open("outputs/words.json", "w", encoding="utf-8") as f:
        json.dump({"blocked": BLOCKED, "words": words}, f, indent=2)
        f.write("\n")


if __name__ == "__main__":
    main()
`;

const TESTS = String.raw`"""Tests on a small invented shop of tea. They run with pytest on your computer
and with the workspace's own test runner."""
import copy

from adverts.words import blocked, split_words, word_totals


def line(search, clicks, spent, orders):
    return {"search": search, "clicks": clicks, "spent": spent, "orders": orders}


SEARCHES = [
    line("green tea", 100, 20.10, 6),
    line("Green tea, free sample", 30, 7.20, 0),
    line("tea for tea lovers", 10, 2.00, 1),
    line("free-tea", 20, 4.05, 0),
    line("green cup", 5, 1.10, 0),
]


def test_a_search_becomes_a_set_of_words():
    assert split_words("Second-hand lamp, oak") == {"second", "hand", "lamp", "oak"}
    assert split_words("  LAMP   e27/lamp ") == {"lamp", "e27"}
    assert split_words("café & tea") == {"café", "tea"}
    assert split_words("?!") == set()


def test_each_word_adds_all_its_searches():
    before = copy.deepcopy(SEARCHES)
    totals = {t["word"]: t for t in word_totals(SEARCHES)}
    assert SEARCHES == before
    assert totals["green"] == {"word": "green", "searches": 3, "clicks": 135, "spent": 28.40, "orders": 6}
    assert totals["free"] == {"word": "free", "searches": 2, "clicks": 50, "spent": 11.25, "orders": 0}


def test_a_word_written_twice_counts_once():
    totals = {t["word"]: t for t in word_totals(SEARCHES)}
    assert totals["tea"] == {"word": "tea", "searches": 4, "clicks": 160, "spent": 33.35, "orders": 7}


def test_the_most_expensive_word_comes_first():
    assert [t["word"] for t in word_totals(SEARCHES)] == ["tea", "green", "free", "sample", "for", "lovers", "cup"]
    equal = [line(word, clicks, 0.50, 0) for word, clicks in (("spoon", 2), ("kettle", 1), ("tray", 3), ("bowl", 1))]
    assert [t["word"] for t in word_totals(equal + [line("mug", 1, 0.60, 0)])] == ["mug", "bowl", "kettle", "spoon", "tray"]


def test_blocked_searches_count_once():
    assert blocked(SEARCHES, ["free", "sample"]) == {"searches": 2, "clicks": 50, "spent": 11.25, "orders": 0}
    assert blocked(SEARCHES, ["cup", "lovers"]) == {"searches": 2, "clicks": 15, "spent": 3.10, "orders": 1}


def test_only_whole_words_are_blocked():
    assert blocked(SEARCHES, ["Free"])["searches"] == 2
    assert blocked(SEARCHES, ["love", "sam"]) == {"searches": 0, "clicks": 0, "spent": 0, "orders": 0}
    assert blocked(SEARCHES, [])["searches"] == 0
`;

export const HARBOR_ADVERTS_TEMPLATE = {
  id: "harbor-pine-adverts",
  label: "Harbor & Pine — Which words waste our money?",
  entry: "main.py",
  requires: [],
  files: {
    "main.py": MAIN,
    "config.py": CONFIG,
    "adverts/__init__.py": "",
    "adverts/load.py": LOAD,
    "adverts/words.py": TODO,
    "tests/test_words.py": TESTS,
    "RECOMMENDATION.md": "# Which words do we stop?\n\nWrite for the owner of the shop, in about 150 words.\n\n## The words I block, and why\n\n## The words I leave, and why\n\n## What we save, and what I am not sure of\n",
    "README.md": "# Harbor & Pine: which words waste our money?\n\nA Skilltrail practice project. Harbor & Pine is a fictional shop; every figure is invented.\n\nThe shop pays for each click on the advert of its Pier lamp. The file `data/searches.csv` says what people typed before they clicked, in July and August. The Finance mission “Should we pay for these clicks?” reads three large searches by hand. Here, 73 searches of 77 have fewer than 100 clicks: one by one, they say almost nothing. Word by word, they do.\n\nIn an advertising tool, you can block a word: the advert is no longer shown to people who type it. It is often called a “negative keyword”.\n\n1. Open `data/searches.csv` and read the small searches. Which ones come from people who do not want to buy a lamp?\n2. Write the three functions of `adverts/words.py`. Run the tests after each one.\n3. Run `main.py`. For each word, compare the orders with the orders expected. A word with 0 order and 1 expected proves nothing.\n4. Write your words in `BLOCKED`, in `config.py`, and run `main.py` again. Try `\"to\"`, then `\"how\"`. Try `\"wooden\"` too: what do you lose?\n5. Write `RECOMMENDATION.md`.\n\nOn your computer: `python main.py`, and `python -m pytest` for the tests (Python 3.10 or later; nothing else to install, except pytest).\n",
  },
  dataFiles: { "data/searches.csv": "datasets/harbor-adverts/searches.csv" },
  modelFiles: { "adverts/words.py": MODEL },
  grid: [
    "All tests pass, and BLOCKED holds the words of the recommendation.",
    "Each blocked word has a reason in its meaning, and not only in its figures.",
    "Each blocked word had enough clicks: several orders were expected.",
    "The recommendation leaves at least one word with 0 order, and says why.",
    "What is saved comes from the program, and searches with two blocked words count once.",
    "It says how many orders would be lost.",
    "It says that the next two months can be different, and when to look again.",
    "The owner can read it without knowing Python.",
  ],
  model: [
    "Block five words: “how”, “plans”, “free”, “repair” and “bulb”. These people want to make, repair or light a lamp that is not ours. Their 833 clicks cost €249 in two months and brought no order. At the usual rate, we expected about 20.",
    "Without them, the advert would have left €444 and not €195. If you add the cost of the five words one by one, you find €281: that is too much. Here, each search with “free” also has “plans”, and it would count twice.",
    "I leave “second” (hand) and “cheap”. Each one brought one order where we expected four, and loses about €36. These people may still buy: let us pay less for their clicks, and count again.",
    "“bedside” loses €34, and I do not touch it: someone who types “wooden bedside lamp” wants our lamp. I leave “kids” too. It has no order, but only 53 clicks: we expected one order, so zero says nothing.",
    "Look at “gift”: 15 orders where we expected five. A page about wooden gifts could be the next step.",
    "Do not count on €249 again. I chose these words after I saw their figures, and a part of the loss is chance. What makes me sure is their meaning. I will read the new searches at the end of each month: people always find new words.",
  ],
};
