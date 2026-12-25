// First steps with web data: a JSON answer, a missing field, an address, a
// status, several pages, a saved HTML page. One idea per activity, before the
// Web & Data Engineering module, whose first function takes 46 lines. Nothing
// goes on the network: the "answers" are texts or a function given to the learner.

const ANSWER = `{
  "orders": [
    {"id": 501, "customer": {"name": "Ada Lund", "email": "ada@example.com"},
     "lines": [{"product": "Oak lamp", "quantity": 2, "price": 24}, {"product": "Oak box", "quantity": 1, "price": 12}]},
    {"id": 502, "customer": {"name": "Emil Berg", "email": null},
     "lines": [{"product": "Harbor table", "quantity": 1, "price": 120}]},
    {"id": 503, "customer": {"name": "Mina Sato"},
     "lines": []},
    {"id": 504, "customer": null,
     "lines": [{"product": "Oak box", "quantity": 3, "price": 12}]}
  ]
}
`;
const PAGE = `<!doctype html>
<html>
  <head><title>Harbor &amp; Pine: lamps</title></head>
  <body>
    <h1>Lamps</h1>
    <article><h2>Oak lamp</h2><p>€24</p></article>
    <article><h2>Paper <em>lantern</em></h2><p>€12</p></article>
    <article><h2>
      Desk lamp
    </h2><p>€50</p></article>
    <footer><p>Follow us</p></footer>
  </body>
</html>
`;

const KIT = `import json as _json
import random as _random

def _expect(got, expected, what="Your function gives"):
    if got is None or got is ...:
        assert expected is None and got is None, "Your function gives nothing back. Is the return missing?"
        return
    assert got == expected, f"Expected: {expected!r}. {what}: {got!r}."

def _first_difference(got, expected, name):
    if got is None or got is ...:
        raise AssertionError("Your function gives nothing back. Is the return missing?")
    assert isinstance(got, list), f"A list is expected. Yours is: {type(got).__name__}."
    for i, (a, b) in enumerate(zip(got, expected)):
        assert a == b, f"{name} {i + 1}: expected {b!r}, yours is {a!r}."
    assert len(got) == len(expected), f"The list must have {len(expected)} element{'' if len(expected) == 1 else 's'}. Yours has {len(got)}."

`;
export const tests = (body) => KIT + body.trim() + "\n";
export const but = (code, ...pairs) => {
  let out = code;
  for (const [from, to] of pairs) {
    if (!out.includes(from)) throw new Error("wrong answer not built: " + from);
    out = out.replace(from, to);
  }
  return out;
};
const step = (e) => ({ version: 1, kind: "function", mobile: ["py-web-1"], ...e });

const S = {
  json: `import json
from pathlib import Path


def totals(text):
    data = json.loads(text)
    result = []
    for order in data["orders"]:
        total = sum(line["quantity"] * line["price"] for line in order["lines"])
        result.append({"id": order["id"], "total": total})
    return result


print(totals(Path("/data/answer.json").read_text()))
`,
  missing: `import json
from pathlib import Path


def contacts(text):
    result = []
    for order in json.loads(text)["orders"]:
        customer = order.get("customer") or {}
        result.append((order["id"], customer.get("email")))
    return result


print(contacts(Path("/data/answer.json").read_text()))
`,
  url: `from urllib.parse import urlencode


def search_url(base, filters):
    known = {name: value for name, value in filters.items() if value is not None}
    if not known:
        return base
    return base + "?" + urlencode(known)


print(search_url("https://api.example.com/products", {"q": "table & chair", "max": 50, "color": None}))
`,
  status: `import json


def read_answer(status, text):
    if status == 200:
        return json.loads(text)
    if status == 404:
        return None
    raise RuntimeError(f"HTTP {status}")


print(read_answer(200, '{"id": 7, "name": "Oak lamp"}'))
print(read_answer(404, '{"error": "no such product"}'))
`,
  pages: `PAGES = {
    1: {"items": ["Oak lamp", "Oak box"], "next": 2},
    2: {"items": ["Pine shelf"], "next": 3},
    3: {"items": ["Harbor table"], "next": None},
}


def fetch(page):
    print("asked for page", page)
    return PAGES[page]


def all_items(fetch):
    items = []
    page = 1
    while page is not None:
        answer = fetch(page)
        items.extend(answer["items"])
        page = answer["next"]
    return items


print(all_items(fetch))
`,
  html: `from html.parser import HTMLParser
from pathlib import Path


class Titles(HTMLParser):
    def __init__(self):
        super().__init__()
        self.titles = []
        self.inside = False

    def handle_starttag(self, tag, attrs):
        if tag == "h2":
            self.inside = True
            self.titles.append("")

    def handle_endtag(self, tag):
        if tag == "h2":
            self.inside = False

    def handle_data(self, data):
        if self.inside:
            self.titles[-1] += data


def product_names(page):
    reader = Titles()
    reader.feed(page)
    reader.close()
    return [" ".join(title.split()) for title in reader.titles]


print(product_names(Path("/data/lamps.html").read_text()))
`,
  catalogue: `import json


ANSWERS = {
    1: (200, '{"items": [{"id": 1, "name": "Oak lamp", "price": 24}, {"id": 2, "name": "Oak box"}], "next": 2}'),
    2: (200, '{"items": [{"id": 3, "name": "Wine rack", "price": 48}, {"id": 1, "name": "Oak lamp", "price": 24}], "next": null}'),
}


def fetch(page):
    return ANSWERS[page]


def catalogue(fetch):
    products, to_check = {}, []
    page = 1
    while page is not None:
        status, text = fetch(page)
        if status != 200:
            raise RuntimeError(f"HTTP {status} on page {page}")
        answer = json.loads(text)
        for item in answer["items"]:
            if item.get("price") is None:
                if item["id"] not in to_check:
                    to_check.append(item["id"])
            else:
                products[item["id"]] = item
        page = answer["next"]
    ranked = sorted(products.values(), key=lambda item: (item["price"], item["name"]))
    return {"products": [(item["name"], item["price"]) for item in ranked], "to_check": to_check}


print(catalogue(fetch))
`,
};

export const WEB_STEPS = {
  id: "web-first-steps",
  title: "Web data: first steps",
  summary: "Read what a server answers: JSON, missing fields, addresses, statuses, several pages, a saved HTML page. One idea at a time.",
  recap: "On mobile: APIs, JSON and scraping; Python and HTTP APIs. Here: you write the code. Nothing goes on the network: the answers are saved texts.",
  exercises: [
    step({
      id: "py9.json-answer",
      title: "What is in this answer?",
      concepts: ["csv-and-json-stdlib", "web-apis-and-secrets"],
      goal: "Turn a JSON text into dictionaries and lists, and walk down to the value you need.",
      files: { "answer.json": ANSWER },
      instructions: [
        "A shop's server answered with the text in answer.json: a list of orders, each with its lines. Read the file below first.",
        "Write totals(text): a list with one dictionary per order, in the same order: {\"id\": 501, \"total\": 60}. The total is the sum of quantity × price of its lines.",
        "An order without a line has a total of 0.",
      ],
      starter: `import json
from pathlib import Path


def totals(text):
    data = json.loads(text)
    print(type(data), list(data))
    ...


print(totals(Path("/data/answer.json").read_text()))
`,
      solution: S.json,
      tests: tests(`
def test_example():
    """The four orders of the file, with their totals: 60, 120, 0 and 36."""
    text = open("/data/answer.json", encoding="utf-8").read()
    _first_difference(totals(text), [{"id": 501, "total": 60}, {"id": 502, "total": 120}, {"id": 503, "total": 0}, {"id": 504, "total": 36}], "Order")

def test_no_order():
    """An answer without any order gives an empty list."""
    _first_difference(totals('{"orders": []}'), [], "Order")

def test_new_data():
    """Other answers, different at every test run."""
    r = _random.Random(SEED)
    orders = [{"id": 900 + i, "customer": None, "lines": [{"product": "x", "quantity": r.randint(1, 5), "price": r.randint(5, 90)} for _ in range(r.randint(0, 4))]} for i in range(6)]
    expected = [{"id": o["id"], "total": sum(l["quantity"] * l["price"] for l in o["lines"])} for o in orders]
    _first_difference(totals(_json.dumps({"orders": orders})), expected, "Order")`),
      wrong: [
        but(S.json, ['line["quantity"] * line["price"]', 'line["price"]']),
        but(S.json, ['    result = []\n    for order in data["orders"]:\n', '    result = []\n    for order in data["orders"][:4]:\n']),
        but(S.json, ['total = sum(line["quantity"] * line["price"] for line in order["lines"])', 'total = order["lines"][0]["quantity"] * order["lines"][0]["price"] if order["lines"] else 0']),
        but(S.json, ['json.loads(text)', 'text']),
      ],
      hints: [
        "json.loads(text) gives a dictionary with one key: \"orders\". data[\"orders\"] is a list: loop over it.",
        "Inside the loop, order[\"lines\"] is another list. Each line has a quantity and a price.",
        "sum(line[\"quantity\"] * line[\"price\"] for line in order[\"lines\"]) gives 0 when the list is empty.",
      ],
      docs: [["json.loads(text)", "JSON objects { } become dictionaries, arrays [ ] become lists, null becomes None, true and false become True and False."], ["Walk down", "Print the type and the keys at each level: data, data[\"orders\"], data[\"orders\"][0]…"]],
      takeaway: "A JSON answer is dictionaries and lists inside one another. Go down one level at a time.",
      skill: "python.csv-and-json-stdlib.write",
      objectives: { test_new_data: "python.web-apis-and-secrets.write" },
    }),
    step({
      id: "py9.missing-field",
      title: "The email that is not there",
      mobile: ["py-web-1", "py-4"],
      concepts: ["csv-and-json-stdlib", "data-validation", "dictionaries"],
      goal: "Read a field that can be empty, or absent, or inside something absent — without a crash.",
      files: { "answer.json": ANSWER },
      instructions: [
        "Same answer as before. Look at the customers: one has an email, one has null, one has no email at all, and one order has no customer.",
        "Write contacts(text): a list of pairs (id of the order, email). When the email is not known, whatever the reason, give None.",
      ],
      starter: `import json
from pathlib import Path


def contacts(text):
    result = []
    for order in json.loads(text)["orders"]:
        result.append((order["id"], order["customer"]["email"]))
    return result


print(contacts(Path("/data/answer.json").read_text()))
`,
      solution: S.missing,
      tests: tests(`
def _answer(*customers):
    return _json.dumps({"orders": [{"id": i, "lines": [], **c} for i, c in enumerate(customers, 1)]})

def test_example():
    """In the file, only order 501 has an email."""
    text = open("/data/answer.json", encoding="utf-8").read()
    _first_difference(contacts(text), [(501, "ada@example.com"), (502, None), (503, None), (504, None)], "Order")

def test_four_ways_to_miss():
    """An email that is null or absent, a customer that is null or absent: None, four times."""
    text = _answer({"customer": {"email": None}}, {"customer": {}}, {"customer": None}, {})
    _first_difference(contacts(text), [(1, None), (2, None), (3, None), (4, None)], "Order")

def test_new_data():
    """Other customers, different at every test run."""
    r = _random.Random(SEED)
    kinds = [({}, None), ({"customer": None}, None), ({"customer": {"name": "x"}}, None)] + [({"customer": {"email": f"c{i}@example.com"}}, f"c{i}@example.com") for i in range(5)]
    r.shuffle(kinds)
    _first_difference(contacts(_answer(*[k for k, _ in kinds])), [(i, email) for i, (_, email) in enumerate(kinds, 1)], "Order")`),
      wrong: [
        but(S.missing, ['order.get("customer") or {}', 'order.get("customer", {})']),
        but(S.missing, ['customer.get("email")', 'customer.get("email") or "unknown"']),
        but(S.missing, ['customer.get("email")', 'customer["email"]']),
        but(S.missing, ['        result.append(', '        if customer.get("email"):\n            result.append(']),
      ],
      hints: [
        "customer[\"email\"] stops with a KeyError when the key is absent. customer.get(\"email\") gives None.",
        "order.get(\"customer\", {}) is not enough: the key is there, with None as its value, so you get None.",
        "customer = order.get(\"customer\") or {} gives an empty dictionary in both cases. Then .get(\"email\") always works.",
      ],
      docs: [["d.get(key, default)", "The default is used when the key is absent — not when its value is None."], ["value or other", "Gives other when value is None, 0, \"\" or empty. Fine for a dictionary; careful with numbers, where 0 is a real value."]],
      takeaway: "Absent and null are two different things. A good reader accepts both.",
      skill: "python.csv-and-json-stdlib.write",
      objectives: { test_four_ways_to_miss: "python.data-validation.write" },
    }),
    step({
      id: "py9.build-address",
      title: "An address with a trap in it",
      mobile: ["py-http-1", "py-web-1"],
      concepts: ["urls-and-tracking-parameters", "http-requests"],
      goal: "Build the address of a search, even when the words contain & or spaces.",
      instructions: [
        "To ask a server for something precise, you add parameters to the address: https://api.example.com/products?q=lamp&max=50.",
        "Write search_url(base, filters): the base address, then ? and the filters, in the order of the dictionary. A filter whose value is None is left out. Without any filter, give the base address alone, without ?.",
        "Customers search for “table & chair” or “50% off”. The server must receive exactly these words.",
      ],
      starter: `def search_url(base, filters):
    parts = [f"{name}={value}" for name, value in filters.items()]
    return base + "?" + "&".join(parts)


print(search_url("https://api.example.com/products", {"q": "table & chair", "max": 50, "color": None}))
`,
      solution: S.url,
      tests: tests(`
from urllib.parse import parse_qsl as _parse, urlsplit as _split

BASE = "https://api.example.com/products"

def _received(url):
    assert isinstance(url, str), "Your function must return a text."
    assert " " not in url, f"An address holds no space: {url}"
    assert url.startswith(BASE), f"The address must start with {BASE}. Yours: {url}"
    return _parse(_split(url).query, keep_blank_values=True)

def test_special_signs():
    """The server receives “table & chair”, “50% off” and “café + thé” as they were typed."""
    for words in ["table & chair", "50% off", "café + thé", "a=b?"]:
        got = _received(search_url(BASE, {"q": words, "max": 50}))
        assert got == [("q", words), ("max", "50")], f"For {words!r}, the server receives {got}."

def test_none_and_zero():
    """A filter with None is left out; 0 is a real value and stays."""
    got = _received(search_url(BASE, {"q": "lamp", "color": None, "min": 0}))
    assert got == [("q", "lamp"), ("min", "0")], f"The server receives {got}."

def test_no_filter():
    """Without a filter, the address is the base alone."""
    for filters in [{}, {"color": None}]:
        _expect(search_url(BASE, filters), BASE)

def test_new_data():
    """Other words and filters, different at every test run."""
    r = _random.Random(SEED)
    for _ in range(5):
        words = " ".join(r.choice(["oak", "&", "50%", "lamp", "été", "+", "#1"]) for _ in range(4))
        top = r.choice([None, 0, 20, 300])
        got = _received(search_url(BASE, {"q": words, "max": top, "page": 2}))
        assert got == [("q", words)] + ([] if top is None else [("max", str(top))]) + [("page", "2")], f"For {words!r} and {top}, the server receives {got}."`),
      wrong: [
        but(S.url, ["if value is not None", "if value"]),
        but(S.url, ["    if not known:\n        return base\n", ""]),
        but(S.url, [" if value is not None", ""]),
        but(S.url, ["urlencode(known)", `"&".join(f"{n}={str(v).replace(' ', '+')}" for n, v in known.items())`]),
        but(S.url, ["urlencode(known)", `"&".join(f"{n}={str(v).replace(' ', '%20').replace('&', '%26')}" for n, v in known.items())`]),
      ],
      hints: [
        "In an address, & separates two parameters. An & inside a value must be written another way: %26.",
        "Do not write these codes by hand: from urllib.parse import urlencode, then urlencode({\"q\": \"table & chair\"}).",
        "First keep the known filters: {name: value for name, value in filters.items() if value is not None}. If nothing is left, return base.",
      ],
      docs: [["urllib.parse.urlencode(dictionary)", "Gives q=table+%26+chair&max=50. A space becomes +, and the special signs get their code."], ["is not None", "0 and \"\" count as False in an if. To leave out None only, say is not None."]],
      takeaway: "Never glue values into an address by hand: urlencode knows the signs that break it.",
      skill: "python.urls-and-tracking-parameters.write",
      objectives: { test_new_data: "python.http-requests.write" },
    }),
    step({
      id: "py9.status",
      title: "Not found is not broken",
      mobile: ["py-http-1", "py-12"],
      concepts: ["http-requests", "exception-handling"],
      goal: "Look at the status before the content, and never let a failure pass for an answer.",
      instructions: [
        "Every answer of a server comes with a number, its status: 200 means here it is, 404 means this does not exist, 500 means the server failed.",
        "Write read_answer(status, text). For 200, return the data of the JSON text. For 404, return None: the question was fine, and the answer is “nothing”.",
        "For any other status, raise RuntimeError with the message HTTP 500 (with the right number). The program that called you must know that it has no answer.",
      ],
      starter: `import json


def read_answer(status, text):
    return json.loads(text)


print(read_answer(200, '{"id": 7, "name": "Oak lamp"}'))
print(read_answer(404, '{"error": "no such product"}'))
`,
      solution: S.status,
      tests: tests(`
def _raised(status, text):
    try:
        got = read_answer(status, text)
    except RuntimeError as e:
        return str(e)
    except Exception as e:
        raise AssertionError(f"Status {status}: RuntimeError is expected, your function raises {type(e).__name__}.") from None
    raise AssertionError(f"Status {status}: RuntimeError is expected, your function returns {got!r}.")

def test_found():
    """200: the data of the answer, also when it is an empty list."""
    _expect(read_answer(200, '{"id": 7}'), {"id": 7})
    _expect(read_answer(200, "[]"), [])

def test_not_found():
    """404: None, whatever the text says."""
    for text in ['{"error": "no such product"}', "<h1>Not found</h1>", ""]:
        got = read_answer(404, text)
        assert got is None, f"Expected None, your function gives {got!r}."

def test_failures():
    """500, 503, 401 and 429 raise RuntimeError with their number, even if the text is not JSON."""
    for status, text in [(500, "<h1>Oops</h1>"), (503, ""), (401, '{"error": "who are you?"}'), (429, '{"error": "too many"}')]:
        message = _raised(status, text)
        assert message == f"HTTP {status}", f"Expected message: HTTP {status}. Yours: {message}"

def test_new_data():
    """Other statuses and data, different at every test run."""
    r = _random.Random(SEED)
    data = {"id": r.randint(1, 999), "tags": [r.choice("abc") for _ in range(3)]}
    _expect(read_answer(200, _json.dumps(data)), data)
    status = r.choice([400, 403, 418, 502, 504])
    assert _raised(status, "x") == f"HTTP {status}"`),
      wrong: [
        but(S.status, ['    raise RuntimeError(f"HTTP {status}")', "    return None"]),
        but(S.status, ["if status == 200:", "if status < 500 and status != 404:"]),
        but(S.status, ["    if status == 404:\n        return None\n", ""]),
        but(S.status, ["    if status == 200:\n        return json.loads(text)\n    if status == 404:\n        return None\n", "    data = json.loads(text)\n    if status == 200:\n        return data\n    if status == 404:\n        return None\n"]),
        but(S.status, ['f"HTTP {status}"', '"error"']),
      ],
      hints: [
        "Test the status first, and read the text only for 200: an error page is often HTML, and json.loads would stop on it.",
        "Three cases: if status == 200: return json.loads(text), if status == 404: return None, and then everything else.",
        "raise RuntimeError(f\"HTTP {status}\") stops the function and tells the caller why.",
      ],
      docs: [["Families of statuses", "2xx it worked; 3xx it is elsewhere; 4xx the question has a problem (401 who are you, 404 not found, 429 too many questions); 5xx the server has a problem."], ["raise", "An error that is raised gets noticed. A None that is returned gets added up, printed, or sent to a customer."]],
      takeaway: "Status first, content after. “Nothing found” and “no answer” are two different results.",
      skill: "python.http-requests.write",
      objectives: { test_failures: "python.exception-handling.write" },
    }),
    step({
      id: "py9.all-pages",
      title: "There is more on the next page",
      mobile: ["py-http-1"],
      concepts: ["http-requests", "loops"],
      goal: "Follow the pages of an answer until the last one.",
      instructions: [
        "A server rarely sends 5,000 products at once. It sends a page, and says which one comes next.",
        "The function fetch(page) is given. It returns a dictionary: \"items\", a list, and \"next\", the number of the next page, or None on the last one.",
        "Write all_items(fetch): the items of every page, in order. Start with page 1, and ask for each page once.",
      ],
      starter: S.pages.replace(/    items = \[\]\n[\s\S]*?return items\n/, '    answer = fetch(1)\n    return answer["items"]\n'),
      solution: S.pages,
      tests: tests(`
def _server(pages):
    """pages: a list of (number, items). Remembers what was asked."""
    asked, book = [], {}
    for i, (number, items) in enumerate(pages):
        book[number] = {"items": list(items), "next": pages[i + 1][0] if i + 1 < len(pages) else None}
    def fetch(page):
        assert page in book, f"Your code asked for page {page!r}, which does not exist."
        assert len(asked) < 50, "Your code asks for pages without end."
        asked.append(page)
        return book[page]
    return fetch, asked

def _try(pages):
    fetch, asked = _server(pages)
    _first_difference(all_items(fetch), [x for _, items in pages for x in items], "Item")
    assert asked == [n for n, _ in pages], f"Pages expected: {[n for n, _ in pages]}. Yours asked for: {asked}."

def test_three_pages():
    """Three pages give all their items, and each page is asked for once."""
    _try([(1, ["a", "b"]), (2, ["c"]), (3, ["d"])])

def test_one_page_and_an_empty_one():
    """One page alone works, and an empty page in the middle does not stop the reading."""
    _try([(1, ["a"])])
    _try([(1, ["a"]), (2, []), (3, ["b"])])

def test_new_data():
    """Other pages, different at every test run. The next number is not always one more."""
    r = _random.Random(SEED)
    numbers = [1] + sorted(r.sample(range(2, 40), r.randint(2, 6)))
    _try([(n, [f"p{n}-{i}" for i in range(r.randint(0, 3))]) for n in numbers])`),
      wrong: [
        but(S.pages, ['page = answer["next"]', 'page = page + 1 if answer["next"] else None']),
        but(S.pages, ['        page = answer["next"]\n', '        page = answer["next"] if answer["items"] else None\n']),
        but(S.pages, ["items.extend(", "items.append("]),
        but(S.pages, ['    while page is not None:\n        answer = fetch(page)', '    while fetch(page)["next"] is not None:\n        answer = fetch(page)']),
      ],
      hints: [
        "You do not know how many pages there are: use while, not for.",
        "Before the loop: items = [] and page = 1. In the loop: answer = fetch(page), then page = answer[\"next\"].",
        "The loop goes on while page is not None. items.extend(answer[\"items\"]) adds each item; append would add the list itself.",
      ],
      docs: [["while condition:", "Repeats as long as the condition is true. Something in the loop must change it, or it never ends."], ["extend and append", "extend adds the elements of a list one by one; append adds one element."], ["Real servers", "They give the next page as a number, a full address or a code. The loop stays the same."]],
      takeaway: "Follow what the server calls next. Do not guess that it is one more.",
      skill: "python.http-requests.write",
      objectives: { test_one_page_and_an_empty_one: "python.loops.write" },
    }),
    step({
      id: "py9.page-titles",
      title: "Read the names on a saved page",
      concepts: ["web-scraping", "string-methods"],
      goal: "Take texts out of HTML with a reader made for it.",
      files: { "lamps.html": PAGE },
      instructions: [
        "Some shops have no server for programs: there is only the page that people see. lamps.html is a page that was saved.",
        "The class Titles reads a page. Python calls its methods for you: one when a tag opens, one when it closes, one for the text between tags. It is almost complete.",
        "Make product_names(page) return the text of each h2, in order, with single spaces and nothing around: [\"Oak lamp\", \"Paper lantern\", \"Desk lamp\"].",
      ],
      starter: S.html.replace(/    def handle_endtag[\s\S]*?reader\.close\(\)\n    return .*\n/, `    def handle_data(self, data):
        if self.inside:
            self.titles.append(data)


def product_names(page):
    reader = Titles()
    reader.feed(page)
    reader.close()
    return reader.titles
`).replace('            self.inside = True\n            self.titles.append("")\n', "            self.inside = True\n"),
      solution: S.html,
      tests: tests(`
def test_example():
    """The three names of the saved page."""
    _first_difference(product_names(open("/data/lamps.html", encoding="utf-8").read()), ["Oak lamp", "Paper lantern", "Desk lamp"], "Name")

def test_tag_inside():
    """A tag inside the title does not cut the name in two, and & is read as people see it."""
    _first_difference(product_names("<h2>Oak <b>lamp</b> &amp; shade</h2>"), ["Oak lamp & shade"], "Name")
    _first_difference(product_names("<h2>Oak\\n   box</h2>"), ["Oak box"], "Name")

def test_only_titles():
    """The prices, the h1 and the text between the titles are not names."""
    _first_difference(product_names("<h1>Shop</h1><h2>A</h2> and <p>€12</p><h2>B</h2><p>bye</p>"), ["A", "B"], "Name")

def test_new_data():
    """Another page, different at every test run."""
    r = _random.Random(SEED)
    names = [f"{r.choice(['Oak', 'Pine', 'Birch'])} {r.choice(['lamp', 'box', 'desk'])} {i}" for i in range(6)]
    page = "".join(f"<div><h2 class='x'>\\n  {n.replace(' ', r.choice([' ', '  ', ' <i>', chr(10)]), 1)}</h2><p>€{r.randint(5, 90)}</p></div>" for n in names)
    _first_difference(product_names(page), names, "Name")`),
      wrong: [
        but(S.html, ['" ".join(title.split())', "title"]),
        but(S.html, ['" ".join(title.split())', "title.strip()"]),
        but(S.html, ['            self.inside = False\n\n    def handle_data', "            pass\n\n    def handle_data"]),
        but(S.html, ["self.titles[-1] += data", "self.titles[-1] = data"]),
      ],
      hints: [
        "Run the start code: after the first h2, everything is taken. A method is missing: handle_endtag(self, tag), where self.inside becomes False.",
        "Paper <em>lantern</em> gives two texts. When an h2 opens, add an empty title, self.titles.append(\"\"); then add each text to the last one: self.titles[-1] += data.",
        "\" \".join(title.split()) removes the line breaks and the double spaces.",
      ],
      docs: [["HTMLParser", "feed(page) reads the page and calls handle_starttag, handle_data and handle_endtag in the order of the page. Codes such as &amp; are already translated."], ["Before you read a site", "Look for an official access (API) first, read the rules of the site, ask rarely, and leave personal data alone."]],
      takeaway: "HTML is not a text to cut with find(): let a parser tell you what opens and what closes.",
      skill: "python.web-scraping.write",
      objectives: { test_example: "python.string-methods.write" },
    }),
    {
      id: "py9.read-exchange",
      version: 1,
      kind: "questions",
      title: "What did the server say?",
      mobile: ["py-http-1", "py-12"],
      concepts: ["http-requests", "web-scraping"],
      goal: "Read an exchange with a server, and decide what your program should do.",
      instructions: ["Read the exchange, then answer. Nothing runs here."],
      code: `> GET /products?category=lamps&page=2
< 200
{"items": [{"id": 14, "name": "Desk lamp", "price": null}],
 "total": 41, "next": null}

> GET /products/99
< 404
{"error": "no such product"}

> GET /stock
< 503
Retry-After: 30
<html><h1>Back soon</h1></html>`,
      questions: [
        { id: "q_total", prompt: "First exchange. Your program read page 1 (20 items) and this page (1 item). What should it notice?", options: ["Nothing: next is null, so all is read", "It has 21 items, and the server says there are 41", "The price is null, so the page must be asked again", "Page 2 must be read twice, to be sure"], answer: 1, explain: "next says that no page follows, and total says 41. The two do not agree: tell someone, instead of saving half a catalogue.", skill: "python.http-requests.interpret" },
        { id: "q_null", prompt: "What is the price of the Desk lamp?", options: ["€0", "The price of the item before it", "Free until the price is known", "Not known: the server sends null"], answer: 3, explain: "null means no value. Writing 0 would put a free lamp in the shop.", skill: "python.http-requests.interpret" },
        { id: "q_404", prompt: "Second exchange. Should the program ask for product 99 again in 30 seconds?", options: ["No: the server answered, and this product does not exist", "Yes: every error deserves a second try", "Yes, but with a longer address", "No: the server is broken"], answer: 0, explain: "404 is an answer. Trying again is for problems that pass: 503, 429 or a cut connection.", skill: "python.http-requests.interpret" },
        { id: "q_503", prompt: "Third exchange. json.loads stops on this answer. What is the right repair?", options: ["Remove the HTML tags, then call json.loads", "Return an empty stock, so that the rest of the program goes on", "Check the status, wait 30 seconds, then ask again", "Ask again at once, until it works"], answer: 2, explain: "503 means not now, and Retry-After says how long to wait. An empty stock would be a false answer, and asking without a pause makes things worse.", skill: "python.http-requests.interpret" },
        { id: "q_scrape", prompt: "A page was saved in March. Your program reads “€24” in it today. What can you write in a report?", options: ["“The lamp costs €24”", "“The lamp cost €24 on the page saved in March”", "“The lamp has cost €24 since March”", "Nothing: a saved page proves nothing at all"], answer: 1, explain: "A saved page tells what was shown that day. For today's price, look today.", skill: "python.web-scraping.interpret" },
      ],
      hints: ["Compare what each field says with the others.", "4xx is about your question; 5xx is about the server.", "null is not a number."],
      docs: [["Retry or not?", "Again later: 429, 500, 502, 503, 504 and cut connections — with a pause and a limit. Not again: 400, 401, 403, 404."]],
      takeaway: "A status, a field and a date each say one precise thing. Do not make them say more.",
    },
    step({
      id: "py9.catalogue",
      title: "The supplier's catalogue",
      mobile: ["py-http-1", "py-web-1"],
      concepts: ["http-requests", "web-apis-and-secrets", "data-validation"],
      goal: "Put the steps together: pages, statuses, missing prices, and the same product twice.",
      instructions: [
        "fetch(page) returns a pair (status, text). The text is JSON: \"items\" and \"next\", as before. Each item has an id and a name. Its price can be a number, null, or absent.",
        "Write catalogue(fetch), which reads every page from page 1 and returns a dictionary: \"products\", a list of pairs (name, price), cheapest first, then by name; and \"to_check\", the list of the ids without a price, in the order they came.",
        "The same id can come on two pages: count it once. A price of 0 is a price: the paper bags are free.",
        "If a page has another status than 200, raise RuntimeError with a message such as HTTP 503 on page 2. Half a catalogue must never look complete.",
      ],
      starter: S.catalogue.replace(/    products, to_check[\s\S]*?"to_check": to_check}\n/, "    ...\n"),
      solution: S.catalogue,
      tests: tests(`
def _server(pages, bad=None):
    def fetch(page):
        assert 1 <= page <= len(pages), f"Your code asked for page {page!r}, which does not exist."
        if bad and page == bad[1]:
            return bad[0], "<h1>Oops</h1>"
        return 200, _json.dumps({"items": pages[page - 1], "next": page + 1 if page < len(pages) else None})
    return fetch

def _compare(got, products, to_check):
    assert isinstance(got, dict) and set(got) == {"products", "to_check"}, f"A dictionary with products and to_check is expected. Yours: {got!r}."
    _first_difference([tuple(p) for p in got["products"]], products, "Product")
    _first_difference(list(got["to_check"]), to_check, "Id to check")

def test_pages_and_order():
    """Two pages give one list, cheapest first, then by name."""
    fetch = _server([[{"id": 1, "name": "Oak lamp", "price": 24}, {"id": 2, "name": "Wine rack", "price": 48}], [{"id": 3, "name": "Desk", "price": 24}]])
    _compare(catalogue(fetch), [("Desk", 24), ("Oak lamp", 24), ("Wine rack", 48)], [])

def test_prices():
    """No price or null: to check. A price of 0 is a price."""
    fetch = _server([[{"id": 5, "name": "Oak box"}, {"id": 4, "name": "Paper bag", "price": 0}, {"id": 3, "name": "Shelf", "price": None}]])
    _compare(catalogue(fetch), [("Paper bag", 0)], [5, 3])

def test_twice():
    """A product that comes on two pages is there once, with or without a price."""
    fetch = _server([[{"id": 1, "name": "Oak lamp", "price": 24}, {"id": 2, "name": "Oak box"}], [{"id": 1, "name": "Oak lamp", "price": 24}, {"id": 2, "name": "Oak box"}]])
    _compare(catalogue(fetch), [("Oak lamp", 24)], [2])

def test_failure():
    """A page that fails stops everything, with the status and the page."""
    try:
        got = catalogue(_server([[{"id": 1, "name": "Oak lamp", "price": 24}], [], []], bad=(503, 2)))
    except RuntimeError as e:
        assert str(e) == "HTTP 503 on page 2", f"Expected message: HTTP 503 on page 2. Yours: {e}"
    else:
        raise AssertionError(f"RuntimeError is expected. Your function returns {got!r}.")

def test_new_data():
    """Another catalogue, different at every test run."""
    r = _random.Random(SEED)
    items = [{"id": i, "name": f"Item {r.randint(100, 999)}-{i}", "price": r.choice([None, 0, 12, 12, 24, 50])} for i in range(1, 15)]
    for item in items:
        if item["price"] is None and r.random() < 0.5:
            del item["price"]
    pages = [items[0:5], items[5:9] + r.sample(items[0:5], 2), items[9:]]
    products = sorted([(x["name"], x["price"]) for x in items if x.get("price") is not None], key=lambda p: (p[1], p[0]))
    _compare(catalogue(_server(pages)), products, [x["id"] for x in items if x.get("price") is None])`),
      wrong: [
        but(S.catalogue, ['if item.get("price") is None:', 'if not item.get("price"):']),
        but(S.catalogue, ['                if item["id"] not in to_check:\n                    to_check.append(item["id"])', '                to_check.append(item["id"])']),
        but(S.catalogue, ['            raise RuntimeError(f"HTTP {status} on page {page}")', "            break"]),
        but(S.catalogue, ['key=lambda item: (item["price"], item["name"])', 'key=lambda item: item["price"]']),
        but(S.catalogue, ['page = answer["next"]', "page = None"]),
        but(S.catalogue, ['if item.get("price") is None:', 'if item["price"] is None:']),
      ],
      hints: [
        "You have written each part already: the loop of “There is more on the next page”, the status test, and .get for a field that can be absent.",
        "Keep the products in a dictionary by id: products[item[\"id\"]] = item. A second copy then replaces the first one.",
        "Test the price with is None, since 0 is a price. At the end: sorted(products.values(), key=lambda item: (item[\"price\"], item[\"name\"])).",
      ],
      docs: [["A dictionary by id", "The simplest way to keep each thing once."], ["All or nothing", "An error in the middle must stop the reading. A list that looks complete and is not costs more than no list."]],
      takeaway: "Small functions you trust, put together: that is what a data collection script is.",
      skill: "python.web-apis-and-secrets.write",
      objectives: { test_failure: "python.http-requests.write", test_prices: "python.data-validation.write", test_twice: "python.data-validation.write" },
    }),
  ],
};
