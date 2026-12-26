// Harbor & Pine — the shop moves to a new site. Each old address must arrive at
// the right page, in one step: the names do most of the work, a person decides
// the rest. Data: tools/make-move-dataset.py. MOVE_FIGURES is calculated again
// without Python in harbor-move.test.mjs.
export const MOVE_FIGURES = Object.freeze({
  old: 46, new: 40, visits: 34199, sales: 36365, same: 3, matched: 28,
  waiting: { pages: 15, visits: 8249, sales: 7603 }, first: { address: "/products/lighthouse-lamp.html", visits: 2130, sales: 3869 },
  // The decisions of the model answer; null: nothing replaces the page.
  decided: {
    "/products/lighthouse-lamp.html": "/lamps/beacon-lamp", "/products/folding-desk.html": "/desks/pocket-desk", "/products/boxes.html": "/storage",
    "/guides/choose-lamp.html": "/guides/which-lamp", "/products/oak.html": "/samples/oak", "/help/delivery-times.html": "/help/delivery",
    "/guides/oil-a-desk.html": "/guides/oil-or-wax", "/guides/wax-a-desk.html": "/guides/oil-or-wax", "/blog/pine.html": "/woods/pine",
    "/products/garden-chair.html": null, "/blog/delivery.html": null, "/offers/christmas-2023.html": null, "/offers/summer-2022.html": null,
    "/blog/new-website.html": null, "/jobs/carpenter-2021.html": null, "/blog/summer-fair-2019.html": null,
  },
  givenUp: { pages: 7, visits: 1137, sales: 0 }, redirects: 43, oldMoves: 14, dead: 5,
});

const CONFIG = String.raw`"""What you decide by hand. Change it here and run main.py again."""

# For an old address: the new page that answers the same need,
# or None if nothing replaces it and you accept to lose the page.
# For example: "/products/old-name.html": "/lamps/new-name",
DECIDED = {
}
`;

const LOAD = String.raw`"""Reading the files (given)."""
import csv


def _rows(name):
    with open(f"data/{name}.csv", encoding="utf-8", newline="") as f:
        return list(csv.DictReader(f))


def load_old_pages():
    """The pages of the old site: "address", "title", "visits" and "sales" (euros), for three months."""
    return [{**r, "visits": int(r["visits"]), "sales": int(r["sales"])} for r in _rows("old_pages")]


def load_new_pages():
    """The pages of the new site: "address" and "title"."""
    return _rows("new_pages")


def load_old_moves():
    """The redirects of the last move: old address -> address."""
    return {r["from"]: r["to"] for r in _rows("old_moves")}
`;

const DOCS = {
  name: `    """What an address calls its page, to compare two sites.

    The part after the last "/", without what follows "?", without ".html",
    in small letters, with "-" in the place of "_":
    "/products/Reef_Lamp.html?wood=oak" -> "reef-lamp".
    The home page "/" gives ""."""`,
  match: `    """Old address -> new address, for the pages that have the same name.

    old, new: two lists of addresses.
    An address that exists on both sites did not move: leave it out.
    If two new pages have this name, the program cannot choose: leave it out."""`,
  straight: `    """The redirects of the new site: each address goes to its last page, in one step.

    moves: old address -> address (which can have moved too)
    alive: the addresses of the new site

    An address of the new site is a real page: it is never redirected, and a
    road that reaches one has arrived.
    Leave out the roads that turn in circles or end nowhere."""`,
  lost: `    """The old pages that people will not find any more.

    pages: a list of {"address", "title", "visits", "sales"}
    Not lost: a page whose address still exists, or that has a redirect.
    The largest sales first. Equal: the most visits, then alphabetical order."""`,
};
const HEAD = (what) => `"""Where does each old address go?${what}"""


`;
const TODO = `${HEAD(" Write the four functions;\ntests/test_plan.py checks them on small examples.")}def name_of(address):
${DOCS.name}
    raise NotImplementedError


def match(old, new):
${DOCS.match}
    raise NotImplementedError


def straight(moves, alive):
${DOCS.straight}
    raise NotImplementedError


def lost(pages, redirects, alive):
${DOCS.lost}
    raise NotImplementedError
`;
const MODEL = `${HEAD(" (Model version.)")}def name_of(address):
${DOCS.name}
    name = address.split("?")[0].split("/")[-1].lower()
    return name.removesuffix(".html").replace("_", "-")


def match(old, new):
${DOCS.match}
    by_name = {}
    for address in new:
        by_name.setdefault(name_of(address), []).append(address)
    found = {}
    for address in old:
        same = by_name.get(name_of(address), [])
        if address not in new and len(same) == 1:
            found[address] = same[0]
    return found


def straight(moves, alive):
${DOCS.straight}
    short = {}
    for start in moves:
        if start in alive:
            continue
        seen, address = set(), start
        while address in moves and address not in alive and address not in seen:
            seen.add(address)
            address = moves[address]
        if address in alive:
            short[start] = address
    return short


def lost(pages, redirects, alive):
${DOCS.lost}
    gone = [p for p in pages if p["address"] not in alive and p["address"] not in redirects]
    return sorted(gone, key=lambda p: (-p["sales"], -p["visits"], p["address"]))
`;

const MAIN = String.raw`"""Harbor & Pine: the shop moves to a new site.

Run from the project folder: python main.py   (outputs/redirects.csv is written)
"""
import csv
import os

from config import DECIDED
from move.load import load_new_pages, load_old_moves, load_old_pages
from move.plan import lost, match, straight


def words(title):
    """The long words of a title, to see if two titles speak of the same thing."""
    return {w.strip(",.:?!()").lower() for w in title.split() if len(w.strip(",.:?!()")) > 3}


def main():
    pages, new, old_moves = load_old_pages(), load_new_pages(), load_old_moves()
    old_titles = {p["address"]: p["title"] for p in pages}
    new_titles = {p["address"]: p["title"] for p in new}
    visits, sales = sum(p["visits"] for p in pages), sum(p["sales"] for p in pages)
    print(f"Old site: {len(pages)} pages, {visits} visits and {sales} € in three months.")
    print(f"New site: {len(new)} pages.")

    wrong = [f"{a} -> {b}" for a, b in DECIDED.items() if a not in old_titles or (b is not None and b not in new_titles)]
    if wrong:
        print("In config.py, these addresses do not exist:", "; ".join(wrong))

    matched = match(list(old_titles), list(new_titles))
    print(f"{sum(a in new_titles for a in old_titles)} addresses do not change, {len(matched)} are found by their name.")
    doubtful = [a for a in matched if a not in DECIDED and old_titles[a] != new_titles[matched[a]] and not words(old_titles[a]) & words(new_titles[matched[a]])]
    if doubtful:
        print()
        print("Same name, but the titles share no long word. Look at them:")
        for a in doubtful:
            print(f"  {a}  “{old_titles[a]}”")
            print(f"    -> {matched[a]}  “{new_titles[matched[a]]}”")

    chosen = {**matched, **DECIDED}
    chosen = {a: b for a, b in chosen.items() if b is not None}
    redirects = straight({**old_moves, **chosen}, set(new_titles))
    given_up = {a for a, b in DECIDED.items() if b is None}
    gone = lost(pages, redirects, set(new_titles))
    open_questions = [p for p in gone if p["address"] not in given_up]
    print()
    print(f"{len(open_questions)} pages wait for your decision: {sum(p['visits'] for p in open_questions)} visits and {sum(p['sales'] for p in open_questions)} €.")
    for p in open_questions:
        print(f"  {p['sales']:>6} € {p['visits']:>6} visits  {p['address']}  “{p['title']}”")
    if given_up:
        left = [p for p in gone if p["address"] in given_up]
        print(f"{len(left)} pages given up on purpose: {sum(p['visits'] for p in left)} visits and {sum(p['sales'] for p in left)} €.")

    dead = [a for a in old_moves if a not in redirects and a not in new_titles]
    print()
    print(f"{len(redirects)} redirects written, each one in a single step.")
    print(f"Of the {len(old_moves)} redirects of the last move, {len(dead)} arrive nowhere: {', '.join(dead)}")
    os.makedirs("outputs", exist_ok=True)
    with open("outputs/redirects.csv", "w", encoding="utf-8", newline="") as f:
        writer = csv.writer(f, lineterminator="\n")
        writer.writerow(["from", "to"])
        writer.writerows(sorted(redirects.items()))


if __name__ == "__main__":
    main()
`;

const TESTS = String.raw`"""Tests on a small invented shop of tea. They run with pytest on your computer
and with the workspace's own test runner."""
import copy

from move.plan import lost, match, name_of, straight


def test_the_name_of_a_page():
    assert name_of("/products/Reef_Lamp.html?wood=oak") == "reef-lamp"
    assert name_of("/tea/green") == "green"
    assert name_of("/tea/green?from=/mail.html") == "green"
    assert name_of("/html.html") == "html"
    assert name_of("/") == ""


def test_the_same_name_finds_the_new_page():
    old = ["/p/Green_Tea.html", "/p/cup.html", "/p/spoon.html"]
    new = ["/teas/green-tea", "/cups/cup", "/teas"]
    assert match(old, new) == {"/p/Green_Tea.html": "/teas/green-tea", "/p/cup.html": "/cups/cup"}


def test_an_address_that_did_not_move_is_left_out():
    assert match(["/", "/about", "/p/about.html"], ["/", "/about"]) == {"/p/about.html": "/about"}


def test_two_pages_with_one_name_are_left_out():
    assert match(["/p/mint.html"], ["/teas/mint", "/sweets/mint"]) == {}


def test_every_redirect_arrives_in_one_step():
    moves = {"/1": "/2", "/2": "/3", "/3": "/new", "/4": "/3"}
    before = copy.deepcopy(moves)
    assert straight(moves, {"/new", "/other"}) == {"/1": "/new", "/2": "/new", "/3": "/new", "/4": "/new"}
    assert moves == before


def test_circles_and_dead_ends_are_left_out():
    moves = {"/a": "/b", "/b": "/a", "/c": "/a", "/d": "/nothing", "/e": "/new"}
    assert straight(moves, {"/new"}) == {"/e": "/new"}


def test_a_real_page_is_never_redirected():
    # /teas was redirected years ago. Today it is a page again.
    moves = {"/teas": "/p/teas.html", "/p/teas.html": "/teas", "/x": "/p/teas.html", "/y": "/teas", "/teas/old": "/gone"}
    assert straight(moves, {"/teas"}) == {"/p/teas.html": "/teas", "/x": "/teas", "/y": "/teas"}


def test_the_lost_pages_with_the_largest_sales_first():
    def page(address, visits, sales):
        return {"address": address, "title": "Tea", "visits": visits, "sales": sales}

    pages = [page("/e", 5, 0), page("/a", 9, 10), page("/b", 1, 80), page("/d", 5, 0), page("/z", 7, 0), page("/", 99, 99), page("/moved", 50, 50)]
    got = lost(pages, {"/moved": "/new"}, {"/", "/new"})
    assert [p["address"] for p in got] == ["/b", "/a", "/z", "/d", "/e"]
`;

export const HARBOR_MOVE_TEMPLATE = {
  id: "harbor-pine-move",
  label: "Harbor & Pine — The shop moves to a new site",
  entry: "main.py",
  requires: [],
  files: {
    "main.py": MAIN,
    "config.py": CONFIG,
    "move/__init__.py": "",
    "move/load.py": LOAD,
    "move/plan.py": TODO,
    "tests/test_plan.py": TESTS,
    "PLAN.md": "# The move to the new site\n\nWrite for the owner of the shop, in about 150 words.\n\n## What happens to the old addresses\n\n## The pages that we give up, and why\n\n## What to look at after the move\n",
    "README.md": "# Harbor & Pine: the shop moves to a new site\n\nA Skilltrail practice project. Harbor & Pine is a fictional shop; every figure is invented.\n\nThe new site is ready, and all its addresses are different: `/products/pier-lamp.html` becomes `/lamps/pier-lamp`. But search engines, old e-mails and other sites still send people to the old addresses. Without a redirect, these people read “Page not found”, and the shop loses them.\n\nYou prepare the list of the redirects. The names of the pages do most of the work. The rest needs somebody who knows the shop: you.\n\n1. Open the three files of `data/`. `old_pages.csv` has the visits and the sales of three months. `old_moves.csv` has the redirects of the last move: people still use them.\n2. Write the four functions of `move/plan.py`. Run the tests after each one.\n3. Run `main.py`. Read first the pages whose titles have nothing in common: a name can be the same by chance.\n4. For each page that waits, look in `data/new_pages.csv` for the page that answers the same need. Write it in `DECIDED`, in `config.py`. If nothing replaces the page, write `None`: sending people to the home page would only surprise them.\n5. Run `main.py` again until no page waits, then write `PLAN.md`.\n\nOn your computer: `python main.py`, and `python -m pytest` for the tests (Python 3.10 or later; nothing else to install, except pytest).\n",
  },
  dataFiles: { "data/old_pages.csv": "datasets/harbor-move/old-pages.csv", "data/new_pages.csv": "datasets/harbor-move/new-pages.csv", "data/old_moves.csv": "datasets/harbor-move/old-moves.csv" },
  modelFiles: { "move/plan.py": MODEL },
  grid: [
    "All tests pass, and no page waits for a decision.",
    "I read both titles before I chose, and not only the addresses.",
    "The story about the van does not lead to the page about delivery times.",
    "Each page that is given up has a reason. None goes to the home page for want of a better idea.",
    "The plan names the page with the largest sales among those that the program could not find.",
    "It says what is lost, with visits and euros that come from the program.",
    "It says what to look at in the first days, and who does it.",
    "The owner can read it without knowing what a redirect is.",
  ],
  model: [
    "The new site changes 43 of our 46 addresses. People who follow an old link will arrive at the right page, without seeing anything. I prepared 43 of these changes of address: 36 for the pages of today, and 7 for links that are even older.",
    "The program found 28 pages by their name. One was wrong: the story about our van had the same name as the page about delivery times. I corrected it by hand.",
    "15 pages had no page with the same name: 8,249 visits and €7,603 in three months. Half of these sales come from one page, the Lighthouse lamp, now called Beacon. Without this check, we would have lost it on the first day.",
    "We give up 7 pages: the garden chair that we no longer make, the van story, old offers, an old job and old news. They had 1,137 visits and no sale. These people will read “Page not found”, with a link to our lamps and desks.",
    "Do we want to keep the van story? It exists only on the old site. Tell me before the move.",
    "In the first week, I will read the list of the pages not found each morning, and compare the sales of the ten largest pages with the week before. We keep these changes of address as long as we can: old links live for years.",
  ],
};
