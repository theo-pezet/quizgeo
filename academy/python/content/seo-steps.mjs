// Can a search engine find this page? The file robots.txt, the list of pages
// given to search engines, then the first cause that hides a page. Before the
// audit of a whole site, in the next module. Nothing goes on the network.
import { tests as kit, but } from "./web-steps.mjs";

const step = (e) => ({ version: 1, kind: "function", mobile: ["py-web-1"], ...e });
const tests = (body) => kit(`
def _said(got, expected, what):
    assert got is not None or expected is None, f"{what}: the function gives nothing back. Is a return missing?"
    assert got == expected, f"{what}: {expected!r} is expected. Yours is: {got!r}."

${body.trim()}`);

const S = {
  languages: `CODES = {"en", "fr", "de", "en-GB", "en-IE", "fr-FR", "fr-BE", "de-DE", "de-AT", "x-default"}


def language_problems(pages):
    problems = []
    for address, versions in pages.items():
        if address not in versions.values():
            problems.append(f"{address}: does not list itself")
        for code, other in versions.items():
            if code not in CODES:
                problems.append(f"{address}: unknown code {code}")
            if other == address:
                continue
            if other not in pages:
                problems.append(f"{address}: {other} was not found")
            elif address not in pages[other].values():
                problems.append(f"{address}: {other} does not link back")
    return sorted(problems)


pages = {
    "/en/lamp": {"en-UK": "/en/lamp", "fr": "/fr/lampe"},
    "/fr/lampe": {"fr": "/fr/lampe"},
    "/en/desk": {"en-GB": "/en/desk", "fr": "/fr/bureau"},
    "/fr/bureau": {"en-GB": "/en/desk", "fr": "/fr/bureau"},
}
for problem in language_problems(pages):
    print(problem)
`,
  moved: `def arrive(moves, address):
    """The last address, and the number of steps. None in a circle."""
    seen = [address]
    while address in moves:
        address = moves[address]
        if address in seen:
            return None, len(seen)
        seen.append(address)
    return address, len(seen) - 1


def shorten(moves):
    """Each old address goes straight to its last one. Circles are left out."""
    short = {}
    for old in moves:
        last, steps = arrive(moves, old)
        if last is not None:
            short[old] = last
    return short


moves = {
    "/lamp.html": "/lamps/oak",
    "/lamps/oak": "/en/lamps/oak",
    "/en/lamps/oak": "/en/oak-lamp",
    "/sale": "/offers",
    "/offers": "/sale",
}
print(arrive(moves, "/lamp.html"))
print(arrive(moves, "/sale"))
print(shorten(moves))
`,
  robots: `ROBOTS = """# the shop
User-agent: *
Disallow: /cart
Disallow: /search
Allow: /search/help
Disallow: /la

User-agent: PriceBot
Disallow: /
"""


def read_rules(text):
    """The rules for everybody (*): a list of (word, start of the address)."""
    rules, names, reading = [], [], False
    for line in text.splitlines():
        word, colon, value = line.split("#")[0].partition(":")
        word, value = word.strip().lower(), value.strip()
        if word == "user-agent":
            if reading:
                names, reading = [], False
            names.append(value)
        elif word in ("allow", "disallow"):
            reading = True
            if "*" in names and value:
                rules.append((word, value))
    return rules


def allowed(rules, path):
    best, answer = -1, True
    for word, start in rules:
        if path.startswith(start):
            longer = len(start) > best
            if longer or (len(start) == best and word == "allow"):
                best, answer = len(start), word == "allow"
    return answer


rules = read_rules(ROBOTS)
for path in ["/", "/tables/oak", "/cart/pay", "/search/help/delivery", "/lamps/pier"]:
    print(path, "yes" if allowed(rules, path) else "NO")
`,
  sitemap: `import xml.etree.ElementTree as ET


SITEMAP = """<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
  <url><loc>https://harbor-and-pine.example/</loc></url>
  <url><loc>https://harbor-and-pine.example/lamps</loc></url>
  <url><loc>https://harbor-and-pine.example/winter-sale</loc></url>
  <url><loc>https://harbor-and-pine.example/thank-you</loc></url>
</urlset>"""


def addresses(xml):
    root = ET.fromstring(xml.encode())
    return [loc.text.strip() for loc in root.iter("{http://www.sitemaps.org/schemas/sitemap/0.9}loc")]


def compare(listed, pages):
    good = {p["url"] for p in pages if p["status"] == 200 and not p["noindex"]}
    missing = sorted(good - set(listed))
    wrong = sorted(set(listed) - good)
    return missing, wrong


shop = "https://harbor-and-pine.example"
pages = [
    {"url": shop + "/", "status": 200, "noindex": False},
    {"url": shop + "/lamps", "status": 200, "noindex": False},
    {"url": shop + "/tables", "status": 200, "noindex": False},
    {"url": shop + "/winter-sale", "status": 404, "noindex": False},
    {"url": shop + "/thank-you", "status": 200, "noindex": True},
]
missing, wrong = compare(addresses(SITEMAP), pages)
print("to add:   ", missing)
print("to remove:", wrong)
`,
  hidden: `def why_hidden(page, blocked):
    if any(page["path"].startswith(start) for start in blocked):
        return "blocked by robots.txt"
    if page["status"] != 200:
        return f"status {page['status']}"
    if page.get("noindex"):
        return "noindex"
    other = page.get("canonical")
    if other and other != page["path"]:
        return f"the page names {other} instead"
    return None


blocked = ["/cart", "/la"]
pages = [
    {"path": "/tables", "status": 200, "noindex": False, "canonical": "/tables"},
    {"path": "/lamps", "status": 200, "noindex": True, "canonical": "/lamps"},
    {"path": "/shelves", "status": 200, "noindex": False, "canonical": "/"},
    {"path": "/stools", "status": 200},
    {"path": "/old-chair", "status": 404, "noindex": True},
]
for page in pages:
    print(page["path"], "->", why_hidden(page, blocked))
`,
  slow: `FILES = [
    {"name": "page.html", "kb": 24},
    {"name": "style.css", "kb": 41},
    {"name": "chat.js", "kb": 610},
    {"name": "workshop.jpg", "kb": 2900, "width": 4800},
    {"name": "lamp.jpg", "kb": 420, "width": 1440},
    {"name": "wave.png", "kb": 9, "width": 720},
]
SHOWN = {"workshop.jpg": 360, "lamp.jpg": 360, "wave.png": 360}


def seconds(files, megabits):
    kilobytes = sum(f["kb"] for f in files)
    return kilobytes * 8 / 1000 / megabits


def too_large(files, shown):
    result = []
    for f in files:
        if "width" not in f:
            continue
        needed = 2 * shown[f["name"]]
        if f["width"] > needed:
            smaller = f["kb"] * (needed / f["width"]) ** 2
            result.append((f["name"], f["kb"] - smaller))
    return sorted(result, key=lambda pair: pair[1], reverse=True)


print(f"The page: {seconds(FILES, 4):.1f} seconds")
for name, saved in too_large(FILES, SHOWN):
    print(f"  {name}: about {saved:.0f} KB for nothing, {saved * 8 / 1000 / 4:.1f} seconds")
`,
  intent: `LEARN = {"how", "what", "why", "which", "clean", "repair", "ideas"}
BUY = {"buy", "price", "cheap", "delivery", "sale"}


def intent(search):
    words = set(search.lower().split())
    if "harbor" in words:
        return "the shop"
    if words & LEARN:
        return "learn"
    if words & BUY:
        return "buy"
    return "not clear"


def by_intent(rows):
    result = {"the shop": 0, "learn": 0, "buy": 0, "not clear": 0}
    for search, shown in rows:
        result[intent(search)] += shown
    return result


ROWS = [
    ("harbor and pine", 2400),
    ("oak desk lamp", 6000),
    ("how to clean an oak table", 4800),
    ("cheap shower lamp", 700),
    ("pine shelf delivery", 900),
    ("which lamp for a desk", 3100),
    ("Harbor Pine delivery", 300),
]
for search, shown in ROWS:
    print(f"{intent(search):10} {search}")
print(by_intent(ROWS))
`,
  rivals: `def rivals(rows, share=20):
    shown, clicks = {}, {}
    for row in rows:
        pages = shown.setdefault(row["search"], {})
        pages[row["page"]] = pages.get(row["page"], 0) + row["shown"]
        key = (row["search"], row["page"])
        clicks[key] = clicks.get(key, 0) + row["clicks"]
    result = {}
    for search, pages in shown.items():
        total = sum(pages.values())
        strong = [page for page, times in pages.items() if 100 * times >= share * total]
        if len(strong) > 1:
            result[search] = sorted(strong, key=lambda page: (-clicks[(search, page)], page))
    return result


ROWS = [
    {"search": "oak desk lamp", "page": "/lamps", "shown": 2600, "clicks": 31},
    {"search": "oak desk lamp", "page": "/blog/desk-lamps", "shown": 1900, "clicks": 44},
    {"search": "oak desk lamp", "page": "/sale", "shown": 90, "clicks": 2},
    {"search": "clean an oak table", "page": "/guide/oak", "shown": 4100, "clicks": 280},
    {"search": "clean an oak table", "page": "/tables", "shown": 300, "clicks": 1},
    {"search": "pine shelf", "page": "/shelves", "shown": 700, "clicks": 12},
    {"search": "pine shelf", "page": "/shelves?color=white", "shown": 650, "clicks": 12},
]
for search, pages in rivals(ROWS).items():
    print(f"{search}: {' and '.join(pages)}")
`,
  inbound: `def site_of(address):
    site = address.split("//")[1].split("/")[0].lower()
    return site.removeprefix("www.")


def worth_repairing(links, alive):
    sites = {}
    for link in links:
        words = link["rel"].split()
        if "nofollow" in words or "ugc" in words or "sponsored" in words:
            continue
        if link["to"] not in alive:
            sites.setdefault(link["to"], set()).add(site_of(link["from"]))
    return sorted(((page, len(found)) for page, found in sites.items()), key=lambda x: (-x[1], x[0]))


ALIVE = {"/", "/lamps", "/desks", "/guides/oak"}
LINKS = [
    {"from": "https://www.oak-news.example/ten-lamps", "to": "/lamps/reef", "rel": ""},
    {"from": "https://oak-news.example/winter", "to": "/lamps/reef", "rel": "noopener"},
    {"from": "https://Small-Homes.example/", "to": "/lamps/reef", "rel": ""},
    {"from": "https://forum.wood.example/t/12", "to": "/lamps/reef", "rel": "ugc nofollow"},
    {"from": "https://town.example/shops?page=1", "to": "/workshop-day", "rel": ""},
    {"from": "https://town.example/shops?page=2", "to": "/workshop-day", "rel": ""},
    {"from": "https://town.example/news", "to": "/workshop-day", "rel": ""},
    {"from": "https://paid-list.example/", "to": "/old-sale", "rel": "sponsored"},
    {"from": "https://oak-news.example/care", "to": "/guides/oak", "rel": ""},
]
for page, sites in worth_repairing(LINKS, ALIVE):
    print(f"{page}: {sites} {'site' if sites == 1 else 'sites'}")
`,
};

const LOOP = `    best, answer = -1, True
    for word, start in rules:
        if path.startswith(start):
            longer = len(start) > best
            if longer or (len(start) == best and word == "allow"):
                best, answer = len(start), word == "allow"
    return answer
`;

export const SEO_STEPS = [
  step({
    id: "py9.robots",
    title: "The lamps have disappeared from Google",
    concepts: ["seo-technical-audit", "string-methods", "loops"],
    goal: "Say which pages the file robots.txt closes to search engines.",
    instructions: [
      "Each site can have a small text file, robots.txt, which tells programs where they may go. “Disallow: /cart” closes every address that starts with /cart. Last month, somebody wanted to close /last-year, and wrote only /la. Since then, no lamp is in the results.",
      "read_rules is written: it gives the rules that are for everybody, such as (\"disallow\", \"/cart\").",
      "Write allowed(rules, path), which answers True or False. A rule speaks of a path that starts with its text. When several rules speak of the same path, the longest one decides, wherever it is in the file. With the same length, allow wins. With no rule, the path is open.",
    ],
    starter: S.robots.replace(LOOP, "    ...\n"),
    solution: S.robots,
    tests: tests(`
SHOP = [("disallow", "/cart"), ("disallow", "/search"), ("allow", "/search/help"), ("disallow", "/la")]

def test_open_and_closed():
    """An address without a rule is open; /cart and all that follows are closed."""
    for path, expected in [("/", True), ("/tables/oak", True), ("/cart", False), ("/cart/pay", False), ("/old/cart", True)]:
        _said(allowed(SHOP, path), expected, path)

def test_the_lamps():
    """/la closes /lamps too."""
    _said(allowed(SHOP, "/lamps/pier"), False, "/lamps/pier")
    _said(allowed([("disallow", "/last-year")], "/lamps/pier"), True, "/lamps/pier, after the repair")

def test_longest():
    """The longest rule decides, wherever it is in the file."""
    for rules in (SHOP, SHOP[::-1]):
        _said(allowed(rules, "/search/help/delivery"), True, "/search/help/delivery")
        _said(allowed(rules, "/search?q=lamp"), False, "/search?q=lamp")
    _said(allowed([("allow", "/"), ("disallow", "/admin")], "/admin/x"), False, "/admin/x")

def test_same_length():
    """The same address in both: allow wins, in any order."""
    both = [("disallow", "/shop"), ("allow", "/shop")]
    for rules in (both, both[::-1]):
        _said(allowed(rules, "/shop/1"), True, "/shop/1")

def test_no_rule():
    """No rule at all: everything is open. “Disallow: /” closes the whole site."""
    _said(allowed([], "/lamps"), True, "/lamps")
    _said(allowed([("disallow", "/")], "/lamps"), False, "/lamps with “Disallow: /”")

def test_new_sites():
    """Other sites, different at every test run."""
    r = _random.Random(SEED)
    for _ in range(60):
        rules = [(r.choice(["allow", "disallow"]), "/" + "/".join(r.choices("abc", k=r.randint(1, 3)))) for _ in range(r.randint(1, 6))]
        path = "/" + "/".join(r.choices("abc", k=r.randint(1, 4)))
        speak = [(len(s), w == "allow") for w, s in rules if path.startswith(s)]
        _said(allowed(rules, path), max(speak)[1] if speak else True, f"{path} with {rules}")`),
    wrong: [
      but(S.robots, ["path.startswith(start)", "start in path"]),
      but(S.robots, ["path.startswith(start)", "path == start"]),
      but(S.robots, [' or (len(start) == best and word == "allow")', ""]),
      but(S.robots, ["longer = len(start) > best", "longer = True"]),
      but(S.robots, ["longer = len(start) > best", "longer = best < 0"]),
      but(S.robots, ["best, answer = -1, True", "best, answer = -1, False"]),
      but(S.robots, [LOOP, '    return not any(path.startswith(start) for word, start in rules if word == "disallow")\n']),
    ],
    hints: [
      "path.startswith(start) says if a rule speaks of this path. Look at the rules one by one, and remember the best one until now: its length, and what it says.",
      "Before the loop: best = -1 and answer = True. A longer rule replaces both. Is the length the same? Only an allow replaces the answer.",
      "In one line: speak = [(len(start), word == \"allow\") for word, start in rules if path.startswith(start)]. The largest pair decides: max(speak)[1], as True is larger than False.",
    ],
    docs: [["What robots.txt does not do", "It asks programs not to read. It does not hide anything: everybody can open the file, and see the addresses in it. A closed page can even appear in the results, without its text, when other sites link to it."], ["Real files", "They can also hold * and $ inside an address: Disallow: /*.pdf$. This activity leaves them out."]],
    takeaway: "One line of robots.txt can close half of a shop. Before you change it, try the new rules on the list of your best pages.",
    skill: "python.seo-technical-audit.write",
    objectives: { test_open_and_closed: "python.string-methods.write", test_no_rule: "python.string-methods.write" },
  }),
  step({
    id: "py9.sitemap",
    title: "The list that you give to search engines",
    concepts: ["seo-technical-audit", "dictionaries", "data-validation"],
    goal: "Compare the list of pages of a site with its real pages.",
    instructions: [
      "A sitemap is a file where the shop lists the pages that search engines should know. It is often written once, and then forgotten: new pages are missing, and old ones stay.",
      "addresses is written: it reads the file and gives the list of its addresses. pages holds what a visit of the site found: the address, the status, and noindex (the page asks not to be in the results).",
      "A good page answers 200 and does not say noindex. Write compare(listed, pages), which gives back two sorted lists: the good pages that are missing in the sitemap, then the addresses of the sitemap that are not good pages. An address that the visit did not find goes in the second list too.",
    ],
    starter: S.sitemap.replace(/def compare[\s\S]*?return missing, wrong\n/, "def compare(listed, pages):\n    ...\n").replace(/missing, wrong = compare[\s\S]*$/, "print(addresses(SITEMAP))\nprint(compare(addresses(SITEMAP), pages))\n"),
    solution: S.sitemap,
    tests: tests(`
def _page(url, status=200, noindex=False):
    return {"url": url, "status": status, "noindex": noindex}

def _both(listed, pages, missing, wrong):
    got = compare(listed, pages)
    assert got is not None and got is not ..., "Your function gives nothing back. Is the return missing?"
    assert isinstance(got, (tuple, list)) and len(got) == 2, f"Two lists are expected: return missing, wrong. Yours is: {got!r}."
    _said(list(got[0]), missing, "Missing in the sitemap")
    _said(list(got[1]), wrong, "To remove from the sitemap")

def test_missing():
    """Good pages that are not in the list, in alphabetical order."""
    _both(["/a"], [_page("/c"), _page("/a"), _page("/b")], ["/b", "/c"], [])

def test_not_good():
    """A page that is gone, one that moved and one with noindex are not good pages."""
    _both(["/a", "/old", "/thanks", "/moved"], [_page("/a"), _page("/thanks", noindex=True), _page("/old", 404), _page("/moved", 301)], [], ["/moved", "/old", "/thanks"])

def test_bad_pages_are_not_missing():
    """Nobody should add a page with an error, or one that says noindex."""
    _both([], [_page("/old", 404), _page("/thanks", noindex=True), _page("/a")], ["/a"], [])

def test_unknown():
    """An address of the sitemap that the visit did not find."""
    _both(["/a", "/ghost"], [_page("/a")], [], ["/ghost"])

def test_twice():
    """An address written twice in the sitemap comes out once."""
    _both(["/a", "/x", "/x"], [_page("/a"), _page("/x", 410)], [], ["/x"])

def test_new_sites():
    """Another site, different at every test run."""
    r = _random.Random(SEED)
    pages = [_page(f"/p{n:02d}", r.choice([200, 200, 200, 404, 301]), r.random() < 0.2) for n in range(30)]
    r.shuffle(pages)
    listed = [p["url"] for p in pages if r.random() < 0.6] + ["/ghost"]
    good = [p["url"] for p in pages if p["status"] == 200 and not p["noindex"]]
    _both(listed, pages, sorted(u for u in good if u not in listed), sorted(u for u in listed if u not in good))`),
    wrong: [
      but(S.sitemap, [' and not p["noindex"]', ""]),
      but(S.sitemap, ['p["status"] == 200 and ', ""]),
      but(S.sitemap, ['p["status"] == 200', 'p["status"] < 400']),
      but(S.sitemap, ["sorted(good - set(listed))", "[u for u in good if u not in listed][::-1]"], ['good = {p["url"] for p in pages if p["status"] == 200 and not p["noindex"]}', 'good = [p["url"] for p in pages if p["status"] == 200 and not p["noindex"]]'], ["sorted(set(listed) - good)", "sorted(set(listed) - set(good))"]),
      but(S.sitemap, ["sorted(set(listed) - good)", "sorted(u for u in listed if u not in good)"]),
      but(S.sitemap, ["sorted(set(listed) - good)", 'sorted(p["url"] for p in pages if p["url"] in listed and p["url"] not in good)']),
      but(S.sitemap, ["return missing, wrong", "return wrong, missing"]),
    ],
    hints: [
      "Start with the good pages: the address of each page whose status is 200 and whose noindex is False. A set is the right container, as you only ask who is in and who is not.",
      "With two sets a and b, a - b keeps what is in a and not in b. You need this twice, once in each direction.",
      "missing = sorted(good - set(listed)) and wrong = sorted(set(listed) - good). sorted gives a list back.",
    ],
    docs: [["What a sitemap does", "It helps a search engine to find the pages, above all on a large or a new site. It does not make a page appear, and it does not move it up."], ["A name with braces", "In this file, all the tags belong to a namespace. ElementTree writes it before the name of the tag: {address}loc."]],
    takeaway: "Two lists that should be the same never stay so. Compare them with a program, each week, in both directions.",
    skill: "python.seo-technical-audit.write",
    objectives: { test_unknown: "python.data-validation.write", test_twice: "python.data-validation.write" },
  }),
  step({
    id: "py9.languages",
    title: "The English page shown to French people",
    concepts: ["seo-technical-audit", "dictionaries", "conditionals"],
    goal: "Check that the versions of a page in several languages point to each other.",
    instructions: [
      "Harbor Pine has each page in English and in French. In the head of each page, lines called hreflang say where the other versions are. When these lines are wrong, a search engine may ignore them, and show the English page to people in Lyon.",
      "pages gives, for each address, its lines: a code, then an address. The code is a language, such as fr, or a language and a country, such as en-GB. x-default is for everybody else. CODES holds the codes that the shop may use.",
      "Write language_problems(pages), a sorted list of texts. \"/a: does not list itself\" when a page does not name its own address. \"/a: unknown code en-UK\" for a code that is not in CODES.",
      "For each other address: \"/a: /b was not found\" if it is not in pages, or \"/a: /b does not link back\" if the page /b does not name /a.",
    ],
    starter: S.languages.replace(/def language_problems[\s\S]*?return sorted\(problems\)\n/, "def language_problems(pages):\n    problems = []\n    for address, versions in pages.items():\n        ...\n    return sorted(problems)\n"),
    solution: S.languages,
    tests: tests(`
def _list(pages, want, what="The problems are"):
    got = language_problems(pages)
    assert isinstance(got, list), f"A list of texts is expected. Yours is: {got!r}."
    _said(got, want, what)

def test_good():
    """Two pages that name themselves and each other: nothing to say."""
    lines = {"en": "/en", "fr": "/fr", "x-default": "/en"}
    _list({"/en": lines, "/fr": dict(lines)}, [])

def test_itself():
    """A page must be in its own list."""
    _list({"/en": {"fr": "/fr"}, "/fr": {"en": "/en", "fr": "/fr"}}, ["/en: does not list itself"])

def test_code():
    """The United Kingdom is GB in these codes: en-UK is not one of them."""
    _list({"/en": {"en-UK": "/en"}}, ["/en: unknown code en-UK"])

def test_link_back():
    """The English page names the French one, which does not answer."""
    _list({"/en": {"en": "/en", "fr": "/fr"}, "/fr": {"fr": "/fr"}}, ["/en: /fr does not link back"])

def test_not_found():
    """A version that does not exist is said once, as not found."""
    _list({"/en": {"en": "/en", "de": "/de"}}, ["/en: /de was not found"])

def test_several():
    """One page can have several problems. The list is sorted."""
    _list({"/b": {"xx": "/z"}, "/a": {"en": "/a", "fr": "/b"}}, ["/a: /b does not link back", "/b: /z was not found", "/b: does not list itself", "/b: unknown code xx"])

def test_new_data():
    """Other pages, different at every test run."""
    r = _random.Random(SEED)
    pages, want = {}, []
    for n in range(8):
        e, f = f"/en/{n}", f"/fr/{n}"
        pages[e], pages[f] = {"en": e, "fr": f}, {"en": e, "fr": f}
        kind = r.randint(0, 4)
        if kind == 1:
            del pages[f]["en"]
            want.append(f"{e}: {f} does not link back")
        elif kind == 2:
            del pages[f]
            want.append(f"{e}: {f} was not found")
        elif kind == 3:
            del pages[e]["en"]
            want.append(f"{e}: does not list itself")
        elif kind == 4:
            pages[f]["fr-XX"] = pages[f].pop("fr")
            want.append(f"{f}: unknown code fr-XX")
    _list(pages, sorted(want))`),
    wrong: [
      but(S.languages, ["address not in versions.values()", "address not in versions"]),
      but(S.languages, ["            if other == address:\n                continue\n", ""], ["            if other not in pages:", "            if other == address:\n                pass\n            elif other in pages and len(pages[other]) < 2:\n                problems.append(f\"{address}: {other} does not link back\")\n            elif other not in pages:"]),
      but(S.languages, ["            elif address not in pages[other].values():\n                problems.append(f\"{address}: {other} does not link back\")\n", ""]),
      but(S.languages, ["return sorted(problems)", "return problems"]),
      but(S.languages, ["    return sorted(problems)", "        if problems:\n            return problems\n    return problems"]),
      but(S.languages, ["if code not in CODES:", "if len(code) not in (2, 5, 9):"]),
    ],
    hints: [
      "versions is a dictionary: code → address. versions.values() gives its addresses, so address not in versions.values() finds a page that forgets itself.",
      "Go through for code, other in versions.items(). Check the code first. Then, if other is the page itself, continue.",
      "pages[other] gives the lines of the other page. If address is not in pages[other].values(), it does not link back. Check that other is in pages before.",
    ],
    docs: [["Translate, or not?", "hreflang is for versions of the same page. It does not translate anything, and it does not move a page up."], ["The canonical address", "Each version keeps its own. If the French page says that the English one is the main version, the French one may disappear."]],
    takeaway: "A link between two versions counts only when both pages say it. So check all the pages together, and not one at a time.",
    skill: "python.seo-technical-audit.write",
    objectives: { test_not_found: "python.data-validation.write" },
  }),
  step({
    id: "py9.moved",
    title: "The shop has moved three times",
    concepts: ["seo-technical-audit", "loops", "dictionaries"],
    goal: "Follow the old addresses to the last one, and find those that turn in circles.",
    instructions: [
      "At each new version of the site, the addresses changed. The server sends people from the old address to the new one: this is a redirect. After three moves, /lamp.html sends to a page, which sends to another, which sends to a third. Each step takes time, and Google gives up after ten.",
      "moves holds the redirects: old address → new address. Write arrive(moves, address), which gives two values: the last address and the number of steps. An address that did not move: itself and 0.",
      "Two redirects can send to each other for ever. In this case, the last address is None. The number of steps is then the number of different addresses that you met.",
      "Then write shorten(moves): a new dictionary where each old address goes straight to its last one. Leave out those that never arrive.",
    ],
    starter: S.moved.replace(/    seen = \[address\][\s\S]*?len\(seen\) - 1\n/, "    ...\n").replace(/    short = \{\}[\s\S]*?return short\n/, "    ...\n"),
    solution: S.moved,
    tests: tests(`
def _arrive(moves, address, want):
    got = arrive(moves, address)
    assert isinstance(got, (tuple, list)) and len(got) == 2, f"Two values are expected: return address, steps. Yours is: {got!r}."
    _said(tuple(got), want, f"arrive from {address}")

def test_no_move():
    """An address without a redirect: itself, in 0 steps."""
    _arrive({"/a": "/b"}, "/new", ("/new", 0))

def test_three_steps():
    """Three redirects in a row."""
    _arrive({"/a": "/b", "/b": "/c", "/c": "/d"}, "/a", ("/d", 3))

def test_circle():
    """/a sends to /b, which sends back to /a: two addresses, and nobody arrives."""
    _arrive({"/a": "/b", "/b": "/a"}, "/a", (None, 2))
    _arrive({"/a": "/a"}, "/a", (None, 1))

def test_road_to_a_circle():
    """The circle can start further, and not at the first address."""
    _arrive({"/start": "/a", "/a": "/b", "/b": "/a"}, "/start", (None, 3))

def test_shorten():
    """Each old address goes to its last one, in one step."""
    _said(shorten({"/a": "/b", "/b": "/c", "/x": "/c"}), {"/a": "/c", "/b": "/c", "/x": "/c"}, "The short redirects")
    _said(shorten({"/a": "/b", "/b": "/c", "/c": "/d", "/d": "/e"}), {"/a": "/e", "/b": "/e", "/c": "/e", "/d": "/e"}, "The short redirects")

def test_shorten_circle():
    """An address that never arrives is left out."""
    _said(shorten({"/a": "/b", "/b": "/a", "/x": "/y", "/z": "/a"}), {"/x": "/y"}, "The short redirects")

def test_unchanged():
    """The redirects received stay as they were."""
    moves = {"/a": "/b", "/b": "/c"}
    shorten(moves)
    _said(moves, {"/a": "/b", "/b": "/c"}, "The redirects received")

def test_new_data():
    """Other moves, different at every test run."""
    r = _random.Random(SEED)
    moves, want = {}, {}
    for n in range(5):
        road = [f"/v{k}/{n}" for k in range(r.randint(2, 7))]
        moves.update(zip(road, road[1:]))
        want.update({old: road[-1] for old in road[:-1]})
        _arrive(dict(zip(road, road[1:])), road[0], (road[-1], len(road) - 1))
    items = list(moves.items())
    r.shuffle(items)
    _said(shorten(dict(items)), want, "The short redirects")`),
    wrong: [
      but(S.moved, ["return address, len(seen) - 1", "return address, len(seen)"]),
      but(S.moved, ["    while address in moves:", "    if address in moves:"]),
      but(S.moved, ["        if address in seen:", "        if address == seen[0] or len(seen) > 50:"]),
      but(S.moved, ["        if last is not None:\n            short[old] = last", "        short[old] = last"]),
      but(S.moved, ["    short = {}", "    short = dict(moves)"]),
      but(S.moved, ["        last, steps = arrive(moves, old)\n        if last is not None:", "        last = moves.get(moves[old], moves[old])\n        if last not in moves:"]),
    ],
    hints: [
      "while address in moves: address = moves[address]. The loop stops at an address that sends nowhere.",
      "Keep a list of the addresses met. If the new one is already in it, you are in a circle: return None, len(seen).",
      "shorten calls arrive for each old address, and keeps the first of the two values when it is not None.",
    ],
    docs: [["Moved for good", "The server answers 301 (or 308) when the move is final, and 302 when the old address will come back."], ["Not to the home page", "Send each old page to the page that replaces it. If nothing does, answer 404 or 410: a person who wanted a lamp does not want the home page."]],
    takeaway: "Before each new version of a site, list the old addresses, say where each one goes, and check that it arrives in one step.",
    skill: "python.seo-technical-audit.write",
    objectives: { test_circle: "python.loops.write", test_road_to_a_circle: "python.loops.write" },
  }),
  step({
    id: "py9.slow-page",
    title: "Eight seconds to see a lamp",
    concepts: ["seo-technical-audit", "functions", "lists"],
    goal: "Find out why a page is slow on a phone, and which pictures to make smaller first.",
    instructions: [
      "On a phone, the page of the shop takes eight seconds to arrive. Many people leave before. FILES says what the page asks for, with the weight of each file in kilobytes (KB). A picture also has its real width, in points.",
      "Write seconds(files, megabits): the time to receive all the files. Be careful with the units: a connection is sold in megabits per second, and 1 kilobyte is 8 kilobits. 1 megabit is 1,000 kilobits. Do not round.",
      "Write too_large(files, shown). shown gives the width of each picture on the phone. A good screen needs 2 points for each unit of this width: shown at 360, a picture needs 720 points. When it has more, it is too large.",
      "For each picture that is too large, give a pair: its name, and the KB that it could save. A picture that is half as wide is also half as high, so it weighs about a quarter: new weight = weight × (width needed ÷ real width)². The largest saving comes first.",
    ],
    starter: S.slow.replace(/def seconds[\s\S]*?reverse=True\)\n/, "def seconds(files, megabits):\n    ...\n\n\ndef too_large(files, shown):\n    ...\n").replace(/print\(f"The page[\s\S]*$/, "print(seconds(FILES, 4))\nprint(too_large(FILES, SHOWN))\n"),
    solution: S.slow,
    tests: tests(`
def _near(got, expected, what):
    assert isinstance(got, (int, float)), f"{what}: a number is expected. Yours is: {got!r}. Is a return missing?"
    assert abs(got - expected) < 0.01, f"{what}: {expected:.2f} is expected. Yours is {got:.2f}."

def _pairs(files, shown, expected):
    got = too_large(files, shown)
    assert isinstance(got, list), f"A list is expected. Yours is: {got!r}. Is a return missing?"
    assert [p[0] for p in got] == [name for name, _ in expected], f"In this order: {[name for name, _ in expected]}. Yours is: {[p[0] for p in got]}."
    for (name, saved), (_, good) in zip(got, expected):
        _near(saved, good, f"KB saved on {name}")

def test_seconds():
    """500 KB are 4,000 kilobits: 1 second at 4 megabits per second."""
    _near(seconds([{"name": "a", "kb": 500}], 4), 1, "500 KB at 4 megabits")
    _near(seconds([{"name": "a", "kb": 100}, {"name": "b.jpg", "kb": 150, "width": 900}], 8), 0.25, "250 KB at 8 megabits")

def test_nothing_to_receive():
    """No file: 0 second, and no picture."""
    _near(seconds([], 4), 0, "No file")
    _pairs([], {}, [])

def test_one_picture():
    """1,440 points for a place of 360: 720 are enough, so a quarter of the weight."""
    _pairs([{"name": "a.jpg", "kb": 400, "width": 1440}], {"a.jpg": 360}, [("a.jpg", 300)])

def test_good_size():
    """A picture with just enough points, or fewer, is not in the list."""
    _pairs([{"name": "a.jpg", "kb": 90, "width": 720}, {"name": "b.jpg", "kb": 90, "width": 300}], {"a.jpg": 360, "b.jpg": 360}, [])

def test_order():
    """The largest saving first, and not the largest picture. Other files are left out."""
    files = [{"name": "x.js", "kb": 900}, {"name": "wide.png", "kb": 40, "width": 8000}, {"name": "heavy.jpg", "kb": 800, "width": 1000}]
    _pairs(files, {"wide.png": 200, "heavy.jpg": 250}, [("heavy.jpg", 600), ("wide.png", 39.9)])
    assert files[0]["name"] == "x.js" and "width" not in files[0], "The files must stay as they were."

def test_new_pages():
    """Other pages, different at every test run."""
    r = _random.Random(SEED)
    files = [{"name": f"p{n}.jpg", "kb": r.randint(20, 3000), "width": r.randint(300, 5000)} for n in range(8)]
    shown = {f["name"]: r.randint(100, 900) for f in files}
    files.insert(r.randint(0, 8), {"name": "app.js", "kb": r.randint(50, 900)})
    speed = r.choice([2, 5, 10])
    _near(seconds(files, speed), sum(f["kb"] for f in files) / 125 / speed, "This page")
    big = [(f["name"], f["kb"] * (1 - (2 * shown[f["name"]] / f["width"]) ** 2)) for f in files if f.get("width", 0) > 2 * shown.get(f["name"], 9999)]
    _pairs(files, shown, sorted(big, key=lambda p: -p[1]))`),
    wrong: [
      but(S.slow, ["kilobytes * 8 / 1000", "kilobytes / 1000"]),
      but(S.slow, ["kilobytes * 8 / 1000", "kilobytes * 8 / 1024"]),
      but(S.slow, [") ** 2", ")"]),
      but(S.slow, ["2 * shown", "shown"]),
      but(S.slow, ['f["width"] > needed', "True"]),
      but(S.slow, ['f["width"] > needed', 'f["width"] >= needed']),
      but(S.slow, ['f["kb"] - smaller', "smaller"]),
      but(S.slow, [", reverse=True", ""]),
      but(S.slow, ["key=lambda pair: pair[1], ", ""]),
      but(S.slow, ["sorted(result, key=lambda pair: pair[1], reverse=True)", "result"]),
    ],
    hints: [
      "seconds: add the KB, multiply by 8 for the kilobits, divide by 1,000 for the megabits, then divide by the speed.",
      "too_large: a file without \"width\" is not a picture, so skip it. needed = 2 * shown[f[\"name\"]]. Compare it with f[\"width\"].",
      "The new weight is f[\"kb\"] * (needed / f[\"width\"]) ** 2, and the saving is the old weight minus this one. Then sorted(result, key=lambda pair: pair[1], reverse=True).",
    ],
    docs: [["What this leaves out", "A page also waits for the server, and for the programs to run: chat.js costs more than its weight. The browser asks for several files at once, and can show the text before the pictures."], ["Where the real figures are", "In the browser, open the developer tools, then “Network”: it lists each file with its weight. The square is only an estimate: make the smaller picture, and look."]],
    takeaway: "Before you change the code of a slow page, weigh it. One photo straight from the camera is often heavier than all the rest.",
    skill: "python.seo-technical-audit.write",
    objectives: { test_seconds: "python.functions.write", test_order: "python.lists.write" },
  }),
  step({
    id: "py9.why-hidden",
    kind: "debug",
    title: "Repair: the first reason that hides a page",
    concepts: ["seo-technical-audit", "conditionals", "dictionaries"],
    goal: "Give the cause that must be repaired first when a page is not in the results.",
    instructions: [
      "The page of the lamps says noindex. Somebody removed noindex, waited for a month, and nothing changed: robots.txt was closing the page, so no search engine could read it again. The causes have an order.",
      "why_hidden(page, blocked) gives one cause only, the first in this order: the path starts with a text of blocked; the status is not 200; the page says noindex; its canonical address, the one it gives as the real one, is another page. If nothing hides it: None.",
      "The program gives the wrong cause for /lamps and /old-chair, and stops on /stools, whose noindex and canonical are not known. A field that is not there hides nothing. Repair it.",
    ],
    starter: S.hidden.replace(/def why_hidden[\s\S]*?return None\n/, `def why_hidden(page, blocked):
    if page["noindex"]:
        return "noindex"
    if page["canonical"] != page["path"]:
        return f"the page names {page['canonical']} instead"
    if page["status"] != 200:
        return f"status {page['status']}"
    if page["path"] in blocked:
        return "blocked by robots.txt"
    return None
`),
    solution: S.hidden,
    tests: tests(`
def _page(path="/lamps", status=200, **more):
    return {"path": path, "status": status, **more}

def test_one_cause():
    """Each cause alone."""
    _said(why_hidden(_page("/cart/pay"), ["/cart"]), "blocked by robots.txt", "/cart/pay")
    _said(why_hidden(_page(status=404), []), "status 404", "A page with 404")
    _said(why_hidden(_page(noindex=True), []), "noindex", "A page with noindex")
    _said(why_hidden(_page(canonical="/"), []), "the page names / instead", "A page whose canonical is /")

def test_nothing_hides_it():
    """A page with nothing wrong, in full or with missing fields: None."""
    for page in (_page(noindex=False, canonical="/lamps"), _page(), _page(noindex=None, canonical=None), _page(canonical="")):
        _said(why_hidden(page, ["/cart", "/lamps-old"]), None, str(page))

def test_closed_first():
    """A closed page: nobody can read its status, its noindex or its canonical."""
    _said(why_hidden(_page(status=404, noindex=True, canonical="/"), ["/x", "/la"]), "blocked by robots.txt", "A closed page with three other problems")

def test_status_before_the_page():
    """Without a 200, what the page says does not count."""
    _said(why_hidden(_page(status=301, noindex=True, canonical="/"), []), "status 301", "A page that moved")
    _said(why_hidden(_page(noindex=True, canonical="/"), []), "noindex", "A page with noindex and another canonical")

def test_new_pages():
    """Other pages, different at every test run."""
    r = _random.Random(SEED)
    for _ in range(80):
        page = _page(r.choice(["/lamps", "/tables", "/last"]), r.choice([200, 200, 200, 404, 503]), noindex=r.random() < 0.3, canonical=r.choice(["/lamps", "/tables", None]))
        blocked = r.sample(["/la", "/t", "/cart"], r.randint(0, 2))
        closed = any(page["path"][:len(b)] == b for b in blocked)
        causes = [(closed, "blocked by robots.txt"), (page["status"] != 200, f"status {page['status']}"), (page["noindex"], "noindex"), (page["canonical"] not in (None, page["path"]), f"the page names {page['canonical']} instead")]
        _said(why_hidden(page, blocked), next((text for true, text in causes if true), None), f"{page}, blocked: {blocked}")`),
    wrong: [
      but(S.hidden, ['any(page["path"].startswith(start) for start in blocked)', 'page["path"] in blocked']),
      but(S.hidden, ['page.get("noindex")', 'page["noindex"]']),
      but(S.hidden, ["if other and other", "if other"]),
      but(S.hidden, ['    if page["status"] != 200:\n        return f"status {page[\'status\']}"\n', ""], ['        return f"the page names {other} instead"\n', '        return f"the page names {other} instead"\n    if page["status"] != 200:\n        return f"status {page[\'status\']}"\n']),
      but(S.hidden, ['if page.get("noindex"):', 'if "noindex" in page:']),
    ],
    hints: [
      "First the order: the program must ask its four questions in the order of the instructions. The first true answer wins.",
      "in blocked looks for the same text exactly. The rule speaks of all the paths that start with it: any(path.startswith(start) for start in blocked).",
      "page.get(\"noindex\") gives None when the field is not there, and None counts as false. For the canonical: other = page.get(\"canonical\"), then if other and other != page[\"path\"].",
    ],
    docs: [["Why the order matters", "A search engine first reads robots.txt, then asks for the page, then reads what the page says. A cause can only be seen when the ones before it are gone."], ["To take a page out of the results", "Leave it open in robots.txt and write noindex in it. If you close it, nobody can read the noindex."]],
    takeaway: "A page that is not found has a first cause and maybe others behind. Repair them in the order in which a search engine meets them.",
    skill: "python.seo-technical-audit.write",
    objectives: { test_nothing_hides_it: "python.dictionaries.write" },
  }),
  step({
    id: "py9.intent",
    title: "What do these people want?",
    concepts: ["seo-technical-audit", "conditionals", "dictionaries"],
    goal: "Sort the words that people search by what they want, before you write any page.",
    instructions: [
      "“How to clean an oak table” and “cheap oak table” hold the same product. The first person wants an explanation, and the second one wants to buy. The same page cannot please both. What a person wants is called the search intent.",
      "Write intent(search). It gives back one of four texts: \"the shop\" if the search holds the word harbor; or else \"learn\" if it holds a word of LEARN; or else \"buy\" if it holds a word of BUY; or else \"not clear\". Look at whole words, and do not mind capital letters.",
      "Write by_intent(rows). Each row is a search and the number of times that the shop was shown for it. It gives a dictionary with the total for each of the four texts, also when it is 0.",
    ],
    starter: S.intent.replace(/def intent[\s\S]*?return result\n/, "def intent(search):\n    ...\n\n\ndef by_intent(rows):\n    ...\n").replace("{intent(search):10} {search}", "{search}: {intent(search)}"),
    solution: S.intent,
    tests: tests(`
def test_each_group():
    """One search for each of the four answers."""
    for search, expected in [("harbor lamps", "the shop"), ("why does oak turn dark", "learn"), ("oak lamp price", "buy"), ("oak lamp", "not clear")]:
        _said(intent(search), expected, search)

def test_whole_words():
    """how is not in shower, and sale is not in wholesaler."""
    _said(intent("shower lamp"), "not clear", "shower lamp")
    _said(intent("lamp wholesaler"), "not clear", "lamp wholesaler")

def test_capital_letters():
    """People type as they like."""
    _said(intent("HOW to hang a shelf"), "learn", "HOW to hang a shelf")
    _said(intent("Harbor lamps"), "the shop", "Harbor lamps")

def test_order():
    """Two groups are possible: the name of the shop first, then the question."""
    _said(intent("cheap harbor lamp"), "the shop", "cheap harbor lamp")
    _said(intent("how to repair a harbor chair"), "the shop", "how to repair a harbor chair")
    _said(intent("which cheap lamp"), "learn", "which cheap lamp")

def test_totals():
    """The times shown, and not the number of searches. The four groups are always there."""
    _said(by_intent([("oak lamp", 10), ("buy a lamp", 5), ("lamp sale", 7)]), {"the shop": 0, "learn": 0, "buy": 12, "not clear": 10}, "Three searches")
    _said(by_intent([]), {"the shop": 0, "learn": 0, "buy": 0, "not clear": 0}, "No search")

def test_new_searches():
    """Other searches, different at every test run."""
    r = _random.Random(SEED)
    groups = [("harbor", "the shop"), ("clean", "learn"), ("ideas", "learn"), ("delivery", "buy"), ("cheap", "buy"), ("shower", "not clear"), ("oak", "not clear")]
    rows, total = [], {"the shop": 0, "learn": 0, "buy": 0, "not clear": 0}
    for _ in range(25):
        (word, group), shown = r.choice(groups), r.randint(1, 900)
        words = ["lamp", "table", word]
        r.shuffle(words)
        rows.append((" ".join(words), shown))
        total[group] += shown
    _said(by_intent(rows), total, "25 searches")`),
    wrong: [
      but(S.intent, ["words = set(search.lower().split())", "words = set(search.split())"]),
      but(S.intent, ["if words & LEARN:", "if any(w in search.lower() for w in LEARN):"]),
      but(S.intent, ["if words & BUY:", "if any(w in search.lower() for w in BUY):"]),
      but(S.intent, ['    if words & LEARN:\n        return "learn"\n', ""], ['    return "not clear"', '    if words & LEARN:\n        return "learn"\n    return "not clear"']),
      but(S.intent, ['    if "harbor" in words:\n        return "the shop"\n', ""], ['    return "not clear"', '    if "harbor" in words:\n        return "the shop"\n    return "not clear"']),
      but(S.intent, ["+= shown", "+= 1"]),
      but(S.intent, ['result = {"the shop": 0, "learn": 0, "buy": 0, "not clear": 0}', "result = {}"], ["result[intent(search)] += shown", "result[intent(search)] = result.get(intent(search), 0) + shown"]),
    ],
    hints: [
      "search.lower().split() gives the list of the words, in small letters. Looking for \"how\" in the whole text would also find it in shower.",
      "With two sets, words & LEARN gives the words that are in both. An empty set counts as false. The order of your if lines decides when two groups are possible.",
      "by_intent: start with the four texts at 0, then result[intent(search)] += shown for each row.",
    ],
    docs: [["When it is not clear", "Type the words in a search engine and look at the first results. If they are all shops, people want to buy. If they are all guides, a product page will hardly rise there."], ["What to do with each group", "Learn: a guide that answers, with a link to the product. Buy: a product or a category page, with the price and the delivery. The shop: these people already know you."]],
    takeaway: "Before you write a page, ask what the person wants to do next. A list of words will always leave some searches unclear: count them, and go and look.",
    skill: "python.seo-technical-audit.write",
    objectives: { test_order: "python.conditionals.write", test_totals: "python.dictionaries.write" },
  }),
  step({
    id: "py9.rivals",
    title: "Two pages, one search",
    concepts: ["seo-technical-audit", "dictionaries", "lists"],
    goal: "Find the searches where two pages of the same shop stand in each other's way.",
    instructions: [
      "Last year the shop wrote a guide about desk lamps. Since then, a search engine shows sometimes the guide and sometimes the product page for the same words, and neither rises. This is called cannibalisation.",
      "Each row says how many times one page was shown for one search, and its clicks. The same page can have several rows for the same search, one for each month: add them.",
      "Write rivals(rows, share=20). For each search, keep the pages that have at least share percent of all the times shown for this search. If two pages or more are left, the search goes in the result, with the list of these pages: most clicks first, and alphabetical order when they are equal.",
    ],
    starter: S.rivals.replace(/def rivals[\s\S]*?return result\n/, "def rivals(rows, share=20):\n    ...\n").replace(/for search, pages in rivals[\s\S]*$/, "print(rivals(ROWS))\n"),
    solution: S.rivals,
    tests: tests(`
def _row(search, page, shown, clicks=0):
    return {"search": search, "page": page, "shown": shown, "clicks": clicks}

def test_two_pages():
    """Two pages share a search. Another search has only one."""
    _said(rivals([_row("lamp", "/a", 60, 5), _row("lamp", "/b", 40, 1), _row("table", "/a", 90, 9)]), {"lamp": ["/a", "/b"]}, "Two pages for lamp")

def test_small_share():
    """A page that is shown now and then is not a rival. 20 out of 100 is enough."""
    _said(rivals([_row("lamp", "/a", 81), _row("lamp", "/b", 19)]), {}, "81 and 19")
    _said(rivals([_row("lamp", "/a", 80), _row("lamp", "/b", 20)]), {"lamp": ["/a", "/b"]}, "80 and 20")

def test_most_clicks_first():
    """The page with the most clicks, and not the one shown most often."""
    _said(rivals([_row("lamp", "/a", 60, 1), _row("lamp", "/c", 50, 4), _row("lamp", "/b", 50, 4)]), {"lamp": ["/b", "/c", "/a"]}, "Three pages")

def test_several_months():
    """One page with two rows is one page. Its rows are added."""
    _said(rivals([_row("lamp", "/a", 50, 3), _row("lamp", "/a", 50, 3)]), {}, "One page, two months")
    _said(rivals([_row("lamp", "/a", 70, 5), _row("lamp", "/b", 15, 3), _row("lamp", "/b", 15, 3)]), {"lamp": ["/b", "/a"]}, "/b in two months")

def test_other_share():
    """The share can change."""
    rows = [_row("lamp", "/a", 70, 2), _row("lamp", "/b", 30, 1)]
    _said(rivals(rows, share=40), {}, "share=40")
    _said(rivals(rows, share=30), {"lamp": ["/a", "/b"]}, "share=30")

def test_new_report():
    """Another report, different at every test run."""
    r = _random.Random(SEED)
    rows = [_row(r.choice(["lamp", "table", "shelf"]), r.choice(["/a", "/b", "/c", "/d"]), r.choice([5, 20, 200]), r.randint(0, 3)) for _ in range(24)]
    expected = {}
    for search in {x["search"] for x in rows}:
        mine = [x for x in rows if x["search"] == search]
        total = sum(x["shown"] for x in mine)
        keep = [(-sum(x["clicks"] for x in mine if x["page"] == page), page) for page in {x["page"] for x in mine} if sum(x["shown"] for x in mine if x["page"] == page) * 5 >= total]
        if len(keep) > 1:
            expected[search] = [page for _, page in sorted(keep)]
    _said(rivals(rows), expected, "24 rows")`),
    wrong: [
      but(S.rivals, [">= share * total", "> share * total"]),
      but(S.rivals, ["100 * times >= share * total", "times >= share"]),
      but(S.rivals, ["100 * times >= share * total", "times >= 0"]),
      but(S.rivals, ["(-clicks[(search, page)], page)", "-pages[page]"]),
      but(S.rivals, ["(-clicks[(search, page)], page)", "(clicks[(search, page)], page)"]),
      but(S.rivals, ["(-clicks[(search, page)], page)", "-clicks[(search, page)]"]),
      but(S.rivals, ['pages.get(row["page"], 0) + row["shown"]', 'row["shown"]']),
      but(S.rivals, ['clicks.get(key, 0) + row["clicks"]', 'row["clicks"]']),
      but(S.rivals, ["len(strong) > 1", "strong"]),
      but(S.rivals, ["share * total", "20 * total"]),
    ],
    hints: [
      "First add the rows. A dictionary in a dictionary is right here: shown[search][page] is a number. shown.setdefault(search, {}) gives the inner one, and makes it when it is not there.",
      "Then take each search. total is the sum of its pages. Keep a page when 100 * times >= share * total, and look at how many are left.",
      "Two orders in one: sorted(strong, key=lambda page: (-clicks_of_page, page)). The minus puts the most clicks first, and the name decides when they are equal.",
    ],
    docs: [["Is it always a problem?", "No. A guide and a product page can both be useful for the same words, and the name of the shop shows many pages. Look at the two pages: do they answer the same need?"], ["What to do", "Keep the page that serves people best, move what is good in the other one into it, and redirect the old address. If you need both, give each its own subject, and link them. Then wait some weeks before you judge."]],
    takeaway: "More pages do not mean more visits. Two pages that answer the same need share the links and the clicks. One good page is often better.",
    skill: "python.seo-technical-audit.write",
    objectives: { test_several_months: "python.dictionaries.write", test_most_clicks_first: "python.lists.write" },
  }),
  step({
    id: "py9.links-in",
    title: "They recommend a page that is gone",
    concepts: ["seo-technical-audit", "dictionaries", "string-methods"],
    goal: "Find the lost pages that other sites still recommend, and repair the most useful ones first.",
    instructions: [
      "A link from another site is called a backlink. It brings visitors, and it is one of the signs that a search engine uses to know which pages people trust. When the page of the shop is gone, the visitors and the sign are lost. A redirect brings them back.",
      "Write site_of(address). It gives the name of the site, in small letters and without \"www.\" at the start: \"https://www.Oak-News.example/ten-lamps\" gives \"oak-news.example\".",
      "Each link says from which address it comes, to which page of the shop it goes, and its rel: a text with zero, one or several words. Leave out the links whose rel holds nofollow, ugc or sponsored: their site says that it does not vouch for them.",
      "Write worth_repairing(links, alive). For each page that is not in alive, count the different sites that link to it. Give a list of pairs (page, number of sites): most sites first, and alphabetical order when they are equal.",
    ],
    starter: S.inbound.replace(/def site_of[\s\S]*?\n\n\nALIVE/, "def site_of(address):\n    ...\n\n\ndef worth_repairing(links, alive):\n    ...\n\n\nALIVE").replace(/for page, sites in worth[\s\S]*$/, "print(site_of(LINKS[0][\"from\"]))\nprint(worth_repairing(LINKS, ALIVE))\n"),
    solution: S.inbound,
    tests: tests(`
def _link(source, to="/old", rel=""):
    return {"from": source, "to": to, "rel": rel}

def test_name_of_the_site():
    """One name, however the address is written."""
    for address, expected in [("https://www.Oak-News.example/ten-lamps", "oak-news.example"), ("http://oak-news.example", "oak-news.example"), ("https://forum.wood.example/t/12?p=2", "forum.wood.example"), ("https://awww.example/www.html", "awww.example"), ("https://a.example/go/https://b.example/x", "a.example")]:
        _said(site_of(address), expected, address)

def test_sites_and_not_links():
    """Three links from one site count as one site."""
    links = [_link("https://a.example/1"), _link("https://www.a.example/2"), _link("https://A.example/3"), _link("https://b.example/")]
    _said(worth_repairing(links, {"/"}), [("/old", 2)], "Four links, two sites")

def test_only_lost_pages():
    """A page that is still there needs no repair."""
    _said(worth_repairing([_link("https://a.example/", "/lamps"), _link("https://a.example/", "/gone")], {"/lamps"}), [("/gone", 1)], "One page is gone")
    _said(worth_repairing([], {"/lamps"}), [], "No link")

def test_links_without_a_recommendation():
    """nofollow, ugc and sponsored are left out, also next to other words. noopener says nothing about trust."""
    links = [_link("https://a.example/", rel="nofollow"), _link("https://b.example/", rel="noopener ugc"), _link("https://c.example/", rel="sponsored noopener"), _link("https://d.example/", rel="noopener")]
    _said(worth_repairing(links, set()), [("/old", 1)], "Four links, one recommendation")
    _said(worth_repairing(links[:3], set()), [], "No recommendation at all")

def test_order():
    """Most sites first, then alphabetical order. A page with many links from one site comes after."""
    links = [_link(f"https://a.example/{n}", "/many-links") for n in range(9)] + [_link("https://a.example/", "/two"), _link("https://b.example/", "/two"), _link("https://b.example/", "/also-one")]
    _said(worth_repairing(links, set()), [("/two", 2), ("/also-one", 1), ("/many-links", 1)], "Three pages")

def test_new_links():
    """Other links, different at every test run."""
    r = _random.Random(SEED)
    pages, names = ["/a", "/b", "/c", "/d"], ["one", "two", "three", "four", "five"]
    alive, rels = {r.choice(pages)}, ["", "", "noopener", "nofollow", "ugc noopener", "sponsored"]
    links, sites = [], {}
    for n in range(30):
        name, page, rel = r.choice(names), r.choice(pages), r.choice(rels)
        links.append(_link(f"https://{r.choice(['', 'www.'])}{r.choice([name, name.title()])}.example/{n}", page, rel))
        if page not in alive and rel in ("", "noopener"):
            sites.setdefault(page, set()).add(name)
    _said(worth_repairing(links, alive), sorted([(page, len(found)) for page, found in sites.items()], key=lambda x: (-x[1], x[0])), "30 links")`),
    wrong: [
      but(S.inbound, [".lower()", ""]),
      but(S.inbound, ['.removeprefix("www.")', '.replace("www.", "")']),
      but(S.inbound, ['.removeprefix("www.")', ""]),
      but(S.inbound, ['.split("//")[1]', '.split("//")[-1]']),
      but(S.inbound, ['set()).add(site_of(link["from"]))', 'set()).add(link["from"])']),
      but(S.inbound, ['link["to"] not in alive', "True"]),
      but(S.inbound, ['"nofollow" in words or "ugc" in words or "sponsored" in words', '"nofollow" in words']),
      but(S.inbound, ['"nofollow" in words or "ugc" in words or "sponsored" in words', 'link["rel"] in ("nofollow", "ugc", "sponsored")']),
      but(S.inbound, ['"nofollow" in words or "ugc" in words or "sponsored" in words', "words"]),
      but(S.inbound, ["(-x[1], x[0])", "-x[1]"]),
      but(S.inbound, ["(-x[1], x[0])", "(x[1], x[0])"]),
    ],
    hints: [
      "address.split(\"//\")[1] takes away https:. The name ends at the next \"/\". removeprefix(\"www.\") takes these letters away only at the start.",
      "A set keeps each name once: sites.setdefault(page, set()).add(name). At the end, len gives the number of different sites.",
      "link[\"rel\"].split() gives the words, and an empty list for an empty text. For the order: key=lambda pair: (-pair[1], pair[0]).",
    ],
    docs: [["Sites, and not links", "A site that writes your address at the bottom of all its pages gives you hundreds of links, and one recommendation. Tools call these sites referring domains."], ["How to get more", "Make something that others want to show: a guide, a test, figures that nobody else has. Then tell the people who write about it. Do not buy links to rise in the results: search engines forbid it, unless the link says sponsored."]],
    takeaway: "Before you look for new links, repair those that you already have. Send each lost address to the page that answers the same need, and not to the home page.",
    skill: "python.seo-technical-audit.write",
    objectives: { test_sites_and_not_links: "python.dictionaries.write" },
  }),
];
