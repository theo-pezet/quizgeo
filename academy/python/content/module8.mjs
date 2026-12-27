// Module 8 — SQL: ask a database a question. Starts from the first SELECT and
// ends with window functions, on one small shop (Harbor & Pine, fictional).
// The learner writes SQL in a text; Python only opens the database and prints.
// Tests compute the expected rows in Python, never with another query, and run
// the learner's query on shops drawn at each test run. See ../../SQL-MODULE.md.

const SHOP = `CREATE TABLE customers (id INTEGER PRIMARY KEY, name TEXT, city TEXT);
CREATE TABLE products (id INTEGER PRIMARY KEY, name TEXT, category TEXT, price INTEGER, stock INTEGER);
CREATE TABLE orders (id INTEGER PRIMARY KEY, customer_id INTEGER, placed TEXT, status TEXT, delivery INTEGER);
CREATE TABLE lines (order_id INTEGER, product_id INTEGER, quantity INTEGER, price INTEGER);

INSERT INTO customers VALUES
  (1, 'Ada Lund', 'Lyon'), (2, 'Noor Haddad', NULL), (3, 'Emil Berg', 'Porto'),
  (4, 'Mina Sato', 'Lyon'), (5, 'Hugo Blanc', 'Ghent'), (6, 'Ada Lund', 'Porto'),
  (7, 'Lena Roy', NULL);

INSERT INTO products VALUES
  (1, 'Oak lamp', 'Lamps', 24, 12), (2, 'Paper lantern', 'Lamps', 12, 0),
  (3, 'Desk lamp', 'Lamps', 50, 6), (4, 'Pine shelf', 'Storage', 35, 3),
  (5, 'Oak box', 'Storage', 12, 30), (6, 'Wine rack', 'Storage', 51, 4),
  (7, 'Harbor table', 'Tables', 120, NULL), (8, 'Birch desk', 'Tables', 180, 2),
  (9, 'Gift card', 'Gifts', 30, NULL);

INSERT INTO orders VALUES
  (1, 1, '2025-12-20 10:15', 'paid', 5), (2, 3, '2026-01-01 00:05', 'paid', 0),
  (3, 1, '2026-01-14 09:30', 'paid', 5), (4, 4, '2026-02-03 17:45', 'cancelled', 5),
  (5, 5, '2026-02-11 12:00', 'paid', 0), (6, 6, '2026-02-27 20:10', 'paid', 5),
  (7, 1, '2026-03-09 08:20', 'paid', 0), (8, 3, '2026-03-31 18:40', 'paid', 5),
  (9, 5, '2026-04-02 11:05', 'cancelled', 0), (10, 6, '2026-04-18 14:30', 'paid', 0),
  (11, 1, '2026-05-06 16:00', 'paid', 5), (12, 3, '2026-06-12 10:10', 'paid', 0);

INSERT INTO lines VALUES
  (1, 1, 1, 22), (1, 5, 2, 12), (2, 4, 1, 35), (3, 1, 2, 24), (4, 7, 1, 120),
  (5, 7, 1, 110), (5, 5, 1, 12), (6, 2, 3, 12), (7, 6, 1, 51), (7, 1, 1, 24),
  (7, 5, 1, 12), (8, 4, 2, 35), (9, 8, 1, 180), (10, 3, 1, 50), (10, 2, 1, 12),
  (11, 5, 4, 12), (11, 4, 1, 35), (12, 4, 4, 35), (12, 1, 1, 24);
`;
const FILES = { "shop.sql": SHOP };

// A second file for the lessons on texts: what an advertising tool exports.
const ADS = `CREATE TABLE orders_by_source (day TEXT, source TEXT, orders INTEGER);
CREATE TABLE campaigns (name TEXT, clicks INTEGER, spend INTEGER);

INSERT INTO orders_by_source VALUES
  ('2026-05-04', 'email', 12), ('2026-05-04', 'Search', 30), ('2026-05-05', ' Email', 9),
  ('2026-05-05', 'search', 26), ('2026-05-06', 'EMAIL ', 14), ('2026-05-06', 'Social', 7),
  ('2026-05-07', 'search ', 22), ('2026-05-07', ' social', 11);

INSERT INTO campaigns VALUES
  ('FR_search_lamps', 400, 300), ('FR_social_shelves', 500, 200), ('UK_search_lamps', 250, 260),
  ('DACH_search_desks', 320, 410), ('DACH_email_lamps', 180, 45), ('summer test', 90, 120),
  ('UK_social_lamps', 150, 90), ('FR_email_desks', 210, 40);
`;
const ADS_TABLES = [
  ["The tables", "orders_by_source (day, source, orders): one row per day and per word typed by hand. campaigns (name, clicks, spend): one row per campaign. A name is written country_channel_product; spend is in whole euros."],
  ["Texts in SQL", "LOWER(x) writes in small letters, UPPER(x) in capitals. TRIM(x) takes away the spaces at both ends. REPLACE(x, 'a', 'b') changes a piece. LENGTH(x) counts."],
];

// A third file: visits and sales, for the question of what came before a sale.
const VISITS = `CREATE TABLE visits (visitor TEXT, at TEXT, source TEXT);
CREATE TABLE sales (id INTEGER PRIMARY KEY, visitor TEXT, at TEXT, amount INTEGER);

INSERT INTO visits VALUES
  ('v1', '2026-05-02 09:10', 'social'), ('v1', '2026-05-06 20:15', 'email'),
  ('v2', '2026-05-03 12:00', 'search'), ('v2', '2026-05-09 18:30', 'social'),
  ('v3', '2026-05-04 08:45', 'search'), ('v4', '2026-05-05 21:05', 'social'),
  ('v5', '2026-05-07 10:00', 'email'), ('v5', '2026-05-08 10:30', 'search'),
  ('v5', '2026-05-12 19:40', 'email');

INSERT INTO sales VALUES
  (1, 'v1', '2026-05-06 20:31', 85), (2, 'v2', '2026-05-03 12:20', 40),
  (3, 'v3', '2026-05-04 09:02', 120), (4, 'v5', '2026-05-08 10:55', 60),
  (5, 'v5', '2026-05-12 19:58', 35), (6, 'v6', '2026-05-10 14:00', 95);
`;
const VISIT_TABLES = [
  ["The tables", "visits (visitor, at, source): one row each time a visitor arrives, with the name of the link. sales (id, visitor, at, amount): one row per sale, in whole euros. A visitor can come several times, and buy several times."],
  ["Dates", "at is a text such as 2026-05-06 20:15. Written from the year to the minute, two dates compare like two words: the later one is the larger one."],
];

// A fourth file: orders by campaign, and the parcels that came back.
const BACK = `CREATE TABLE orders (id INTEGER PRIMARY KEY, campaign TEXT, sent TEXT);
CREATE TABLE returns (order_id INTEGER, back TEXT);

INSERT INTO orders VALUES
  (1, 'spring', '2026-04-02'), (2, 'spring', '2026-04-05'), (3, 'spring', '2026-04-20'), (4, 'spring', '2026-05-03'),
  (5, 'rugs', '2026-05-10'), (6, 'rugs', '2026-05-31'), (7, 'rugs', '2026-06-20'), (8, 'rugs', '2026-06-25'), (9, 'rugs', '2026-06-28'),
  (10, 'garden', '2026-06-10'), (11, 'garden', '2026-06-22'), (12, 'garden', '2026-06-27'), (13, 'letter', '2026-05-12'), (14, 'letter', '2026-05-20'),
  (15, 'garden', '2026-06-24'), (16, 'garden', '2026-06-29'), (17, 'letter', '2026-05-28');

INSERT INTO returns VALUES
  (2, '2026-04-18'), (3, '2026-06-15'), (5, '2026-05-22'), (5, '2026-05-24'), (10, '2026-06-24'), (13, '2026-05-30');
`;
const BACK_TABLES = [
  ["The tables", "orders (id, campaign, sent): one row per order. returns (order_id, back): one row per parcel that came back. An order sent in two parcels can have two rows in returns, and an order that was kept has none."],
  ["Dates", "sent and back are texts such as 2026-04-18, without the hour. date(sent, '+30 days') gives the text of the day 30 days later (PostgreSQL writes sent + INTERVAL '30 days'). Two such texts compare like two days."],
];

// A fifth file: a small warehouse, one table of facts and one of descriptions that change.
const STAR = `CREATE TABLE sales (id INTEGER PRIMARY KEY, day TEXT, code TEXT, amount INTEGER);
CREATE TABLE products (code TEXT, name TEXT, family TEXT, first_day TEXT, last_day TEXT);

INSERT INTO products VALUES
  ('L1', 'Oak lamp', 'Desk', '2026-01-01', '2026-03-31'), ('L1', 'Oak lamp', 'Bedroom', '2026-04-01', NULL),
  ('D1', 'Pine desk', 'Desk', '2026-01-01', NULL),
  ('B1', 'Night table', 'Bedroom', '2026-02-01', '2026-04-30'), ('B1', 'Night table', 'Small furniture', '2026-05-01', NULL);

INSERT INTO sales VALUES
  (1, '2026-02-10', 'L1', 60), (2, '2026-03-31', 'L1', 60), (3, '2026-04-01', 'L1', 65), (4, '2026-05-06', 'L1', 65),
  (5, '2026-03-12', 'D1', 180), (6, '2026-05-20', 'D1', 180),
  (7, '2026-04-30', 'B1', 80), (8, '2026-05-02', 'B1', 85), (9, '2026-05-09', 'R9', 40);
`;
const STAR_TABLES = [
  ["The tables", "sales (id, day, code, amount): one row per sale, in whole euros. products (code, name, family, first_day, last_day): one row for each period of the life of a product. Both days are included. last_day is NULL when the row is still true today."],
  ["Dates", "The days are texts such as 2026-04-01: the later one is the larger one."],
];

const TABLES = [
  ["The tables", "customers (id, name, city) · products (id, name, category, price, stock) · orders (id, customer_id, placed, status, delivery) · lines (order_id, product_id, quantity, price). One order has one line per product."],
  ["What the columns hold", "Prices are whole euros. lines.price is the price paid that day; products.price is today's price. placed is a text such as 2026-03-31 18:40. status is paid or cancelled. city and stock can be NULL: not known, or made to order."],
];

const START = `import sqlite3
from pathlib import Path

shop = sqlite3.connect(":memory:")
shop.executescript(Path("/data/shop.sql").read_text())

`;
const SHOW = `
result = shop.execute(QUERY)
print([column[0] for column in result.description])
for row in result:
    print(row)
`;
const showAll = (names) => `
for query in [${names.join(", ")}]:
    result = shop.execute(query)
    print([column[0] for column in result.description])
    for row in result:
        print(row)
    print()
`;
const one = (sql) => `${START}QUERY = """\n${sql.trim()}\n"""\n${SHOW}`;
const several = (queries) => `${START}${Object.entries(queries).map(([name, sql]) => `${name} = """\n${sql.trim()}\n"""\n`).join("\n")}${showAll(Object.keys(queries))}`;

// ---------- What every test uses ----------
const KIT = `import random as _random
import sqlite3 as _sqlite3
from pathlib import Path as _Path
from types import SimpleNamespace as _Row

_TABLES = {
    "customers": ["id", "name", "city"],
    "products": ["id", "name", "category", "price", "stock"],
    "orders": ["id", "customer_id", "placed", "status", "delivery"],
    "lines": ["order_id", "product_id", "quantity", "price"],
}

def _open(**tables):
    """A shop in a new database, and its rows as Python objects."""
    db = _sqlite3.connect(":memory:")
    for name, columns in _TABLES.items():
        db.execute(f"CREATE TABLE {name} ({', '.join(columns)})")
        db.executemany(f"INSERT INTO {name} VALUES ({', '.join('?' for _ in columns)})", tables[name])
    return _Row(db=db, **{name: [_Row(**dict(zip(columns, row))) for row in tables[name]] for name, columns in _TABLES.items()})

def _example():
    db = _sqlite3.connect(":memory:")
    db.executescript(_Path("/data/shop.sql").read_text())
    return _open(**{name: db.execute(f"SELECT * FROM {name}").fetchall() for name in _TABLES})

def _shop(seed):
    """Another shop, different at every test run."""
    r = _random.Random(seed)
    people = ["Ada Lund", "Noor Haddad", "Emil Berg", "Mina Sato", "Hugo Blanc", "Lena Roy", "Omar Diallo", "Ida Holm"]
    r.shuffle(people)
    cities = ["Lyon", None, "Porto", "Lyon", None, "Ghent"] + [r.choice(["Lyon", "Porto", "Ghent", None]) for _ in range(3)]
    r.shuffle(cities)
    customers = [(i + 1, name, city) for i, (name, city) in enumerate(zip(people + [people[0]], cities))]
    goods = ["Oak lamp", "Paper lantern", "Desk lamp", "Pine shelf", "Oak box", "Wine rack", "Harbor table", "Birch desk", "Cork board"]
    r.shuffle(goods)
    kinds = ["Lamps", "Lamps", "Lamps", "Storage", "Storage", "Storage", "Tables", "Tables", "Gifts"]
    prices = [50, 51, 49, r.randint(5, 48), r.randint(5, 48), r.randint(60, 200), r.randint(60, 200), r.randint(60, 200), r.randint(5, 48)]
    prices[4] = prices[3]
    r.shuffle(prices)
    products = [(i + 1, n, k, p, r.choice([0, 2, 5, 20, 20, None])) for i, (n, k, p) in enumerate(zip(goods, kinds, prices))]
    products = [(i, n, k, p, 7 if p in (50, 49) or prices.count(p) > 1 else s) for i, n, k, p, s in products]
    days = ["2026-01-01 00:00", "2026-03-31 18:20", "2026-04-01 00:00", "2025-12-31 23:50", "2026-06-01 00:00", "2026-05-31 21:00"]
    days += [f"2026-{r.randint(1, 6):02d}-{r.randint(1, 28):02d} {r.randint(8, 21):02d}:{r.randint(0, 59):02d}" for _ in range(22)]
    # Customer 7 only cancelled, customer 8 never ordered; 1 and 9 share a name.
    orders = [(i + 1, r.choice([1, 2, 3, 4, 9]), day, "paid" if i < 6 or r.random() < 0.75 else "cancelled", r.choice([0, 5, 5])) for i, day in enumerate(days)]
    orders += [(29, 7, "2026-02-10 10:00", "cancelled", 5), (30, 5, "2026-02-12 10:00", "paid", 5), (31, 6, "2026-01-20 10:00", "paid", 5), (32, 6, "2026-05-20 10:00", "cancelled", 0)]
    unsold = r.randint(1, 8)
    today = {p[0]: p[3] for p in products}
    lines = [(o[0], p, r.randint(1, 3), max(1, today[p] - r.choice([0, 0, 2, 3]))) for o in orders for p in r.sample([p for p in today if p != unsold], r.randint(1, 3))]
    return _open(customers=customers, products=products, orders=orders, lines=lines)

def _round(value, digits):
    """Like SQL: 12.25 becomes 12.3 (Python alone gives 12.2)."""
    return round(value + 1e-9, digits)

def _same(a, b):
    if a is None or b is None or isinstance(a, str) or isinstance(b, str):
        return a == b
    return abs(a - b) < 0.011

def _equal(row, other):
    return len(row) == len(other) and all(_same(a, b) for a, b in zip(row, other))

def _rows(n):
    return f"{n} row{'' if n == 1 else 's'}"

def _check(query, s, expected, *columns):
    assert isinstance(query, str) and query.strip(), "Write your SQL between the triple quotes."
    got = [tuple(row) for row in s.db.execute(query)]
    if len(got) == len(expected) and all(_equal(a, b) for a, b in zip(got, expected)):
        return
    if got and len(got[0]) != len(columns):
        raise AssertionError(f"Each row must have {len(columns)} values: {', '.join(columns)}. Yours have {len(got[0])}.")
    left, extra = list(got), []
    missing = []
    for row in expected:
        at = next((i for i, other in enumerate(left) if _equal(row, other)), None)
        if at is None:
            missing.append(row)
        else:
            left.pop(at)
    if not missing and not left:
        raise AssertionError(f"The rows are right, but not their order. First row expected: {expected[0]}. Yours: {got[0]}.")
    if len(expected) == len(got) == 1:
        raise AssertionError(f"Expected: {expected[0]}. Your query gives: {got[0]}.")
    text = f"{_rows(len(expected))} expected, your query gives {_rows(len(got))}."
    if missing:
        text += f" Missing: {missing[0]}."
    if left:
        text += f" Not expected: {tuple(left[0])}."
    raise AssertionError(text)

def _paid(s):
    return [o for o in s.orders if o.status == "paid"]

def _lines_of(s, orders):
    ids = {o.id for o in orders}
    return [l for l in s.lines if l.order_id in ids]

def _money(lines):
    return sum(l.quantity * l.price for l in lines)

`;
// expected(s) is written once per exercise and used on the example and on new shops.
const tests = (expected, body) => KIT + expected.trim() + "\n\n" + body.trim() + "\n";
const NEW = (query, call = "_expected", columns) => `    for i in range(4):
        s = _shop(SEED + i)
        _check(${query}, s, ${call}(s), ${columns})`;
const cols = (...names) => names.map((n) => JSON.stringify(n)).join(", ");

// Before ORDER BY is taught, the rows may come in any order.
const ANY = `

def _any(query, s, expected, *columns):
    try:
        _check(query, s, expected, *columns)
    except AssertionError as e:
        if not str(e).startswith("The rows are right"):
            raise`;

// The lessons on texts have their own tables; the checks are the same.
const ADS_KIT = `
def _ads(sources=(), campaigns=()):
    db = _sqlite3.connect(":memory:")
    db.execute("CREATE TABLE orders_by_source (day TEXT, source TEXT, orders INTEGER)")
    db.execute("CREATE TABLE campaigns (name TEXT, clicks INTEGER, spend INTEGER)")
    db.executemany("INSERT INTO orders_by_source VALUES (?, ?, ?)", sources)
    db.executemany("INSERT INTO campaigns VALUES (?, ?, ?)", campaigns)
    return _Row(db=db, sources=list(sources), campaigns=list(campaigns))

def _export():
    db = _sqlite3.connect(":memory:")
    db.executescript(_Path("/data/ads.sql").read_text())
    return _ads(db.execute("SELECT * FROM orders_by_source").fetchall(), db.execute("SELECT * FROM campaigns").fetchall())

def _other(seed):
    """Another export, different at every test run."""
    r = _random.Random(seed)
    hands = [lambda w: w, lambda w: " " + w, lambda w: w + " ", str.upper, str.capitalize, lambda w: f" {w.upper()} "]
    words = ["search", "email", "social", "partners"]
    sources = [(f"2026-05-{i + 1:02d}", hands[(i + seed) % 6](r.choice(words)), r.randint(5, 60)) for i in range(16)]
    lands = ["FR", "UK", "DACH", "BENELUX", "ES"]
    campaigns = [(f"{land}_{r.choice(words)}_{r.choice(['lamps', 'desks', 'shelves'])}", r.randint(80, 600), r.randint(40, 700)) for land in lands for _ in range(r.randint(1, 3))]
    campaigns += [(name, r.randint(80, 600), r.randint(40, 700)) for name in r.sample(["summer test", "Black Friday", "lamps", "brand"], r.randint(1, 2))]
    r.shuffle(campaigns)
    return _ads(sources, campaigns)
`;
const adsTests = (expected, body) => tests(ADS_KIT.trim() + "\n\n" + expected.trim(), body);
const adsOne = (sql) => one(sql).replace("/data/shop.sql", "/data/ads.sql").replaceAll("shop", "ads");

// Visits and sales have their own tables too.
const VISIT_KIT = `
def _log(visits, sales):
    db = _sqlite3.connect(":memory:")
    db.execute("CREATE TABLE visits (visitor TEXT, at TEXT, source TEXT)")
    db.execute("CREATE TABLE sales (id INTEGER PRIMARY KEY, visitor TEXT, at TEXT, amount INTEGER)")
    db.executemany("INSERT INTO visits VALUES (?, ?, ?)", visits)
    db.executemany("INSERT INTO sales VALUES (?, ?, ?, ?)", sales)
    return _Row(db=db, visits=list(visits), sales=list(sales))

def _export():
    db = _sqlite3.connect(":memory:")
    db.executescript(_Path("/data/visits.sql").read_text())
    return _log(db.execute("SELECT * FROM visits").fetchall(), db.execute("SELECT * FROM sales").fetchall())

def _other(seed):
    """Another month, different at every test run. Two rows of one visitor never share a minute."""
    r = _random.Random(seed)
    people, visits, sales = [f"v{i}" for i in range(1, 15)], [], []
    for person in people:
        minutes = sorted(r.sample(range(0, 40000), 6))
        when = [f"2026-05-{1 + m // 1440:02d} {m % 1440 // 60:02d}:{m % 60:02d}" for m in minutes]
        for at in when:
            if r.random() < 0.65:
                visits.append((person, at, r.choice(["search", "email", "social", "partners"])))
            elif r.random() < 0.8:
                sales.append((person, at, r.randint(10, 200)))
    sales += [("nobody", "2026-05-10 10:00", 70), ("v1", "2026-05-31 10:00", 55)]
    r.shuffle(visits)
    r.shuffle(sales)
    return _log(visits, [(i + 1, *row) for i, row in enumerate(sales)])
`;
const visitTests = (expected, body) => tests(VISIT_KIT.trim() + "\n\n" + expected.trim(), body);
const visitOne = (sql) => one(sql).replace("/data/shop.sql", "/data/visits.sql").replaceAll("shop", "log");

const BACK_KIT = `
def _sent(orders, returns):
    db = _sqlite3.connect(":memory:")
    db.execute("CREATE TABLE orders (id INTEGER PRIMARY KEY, campaign TEXT, sent TEXT)")
    db.execute("CREATE TABLE returns (order_id INTEGER, back TEXT)")
    db.executemany("INSERT INTO orders VALUES (?, ?, ?)", orders)
    db.executemany("INSERT INTO returns VALUES (?, ?)", returns)
    return _Row(db=db, orders=list(orders), returns=list(returns))

def _export():
    db = _sqlite3.connect(":memory:")
    db.executescript(_Path("/data/returns.sql").read_text())
    return _sent(db.execute("SELECT * FROM orders").fetchall(), db.execute("SELECT * FROM returns").fetchall())

def _other(seed):
    """Another spring, different at every test run."""
    r = _random.Random(seed)
    first, orders, returns = _date(2026, 3, 1), [], []
    for i in range(1, 61):
        sent = first + _days(days=r.randint(0, 121))
        orders.append((i, r.choice(["spring", "rugs", "garden", "letter", "partners"]), sent.isoformat()))
        for _ in range(r.choice([0, 0, 0, 1, 1, 2])):
            back = sent + _days(days=r.choice([5, 12, 29, 30, 31, 45]))
            if back <= _date(2026, 6, 30):
                returns.append((i, back.isoformat()))
    r.shuffle(returns)
    return _sent(orders, returns)
`;
const backTests = (expected, body) => "from datetime import date as _date, timedelta as _days\n" + tests(BACK_KIT.trim() + "\n\n" + expected.trim(), body);
const backOne = (sql) => one(sql).replace("/data/shop.sql", "/data/returns.sql");

const STAR_KIT = `
def _house(sales, products):
    db = _sqlite3.connect(":memory:")
    db.execute("CREATE TABLE sales (id INTEGER PRIMARY KEY, day TEXT, code TEXT, amount INTEGER)")
    db.execute("CREATE TABLE products (code TEXT, name TEXT, family TEXT, first_day TEXT, last_day TEXT)")
    db.executemany("INSERT INTO sales VALUES (?, ?, ?, ?)", sales)
    db.executemany("INSERT INTO products VALUES (?, ?, ?, ?, ?)", products)
    return _Row(db=db, sales=list(sales), products=list(products))

def _export():
    db = _sqlite3.connect(":memory:")
    db.executescript(_Path("/data/warehouse.sql").read_text())
    return _house(db.execute("SELECT * FROM sales").fetchall(), db.execute("SELECT * FROM products").fetchall())

def _other(seed):
    """Another warehouse, different at every test run."""
    r = _random.Random(seed)
    sales, products = [], []
    for code in ["L1", "D1", "B1", "C4"]:
        cut = r.sample(range(2, 9), r.choice([0, 1, 2]))
        starts = [1] + sorted(cut)
        for n, month in enumerate(starts):
            end = f"2026-{starts[n + 1] - 1:02d}-28" if n + 1 < len(starts) else None
            products.append((code, "Product " + code, r.choice(["Desk", "Bedroom", "Garden", "Kitchen"]), f"2026-{month:02d}-01", end))
    r.shuffle(products)
    for i in range(1, 50):
        sales.append((i, f"2026-{r.randint(1, 9):02d}-{r.choice([1, 14, 28]):02d}", r.choice(["L1", "D1", "B1", "C4", "R9"]), r.randint(10, 200)))
    return _house(sales, products)
`;
const starTests = (expected, body) => tests(STAR_KIT.trim() + "\n\n" + expected.trim(), body);
const starOne = (sql) => one(sql).replace("/data/shop.sql", "/data/warehouse.sql").replaceAll("shop", "house");

const DEFAULTS = { version: 1, mobile: [], files: FILES };
const ex = (e) => ({ ...DEFAULTS, ...e, docs: e.docs ? [...e.docs, ...(e.files?.["visits.sql"] ? VISIT_TABLES : e.files?.["returns.sql"] ? BACK_TABLES : e.files?.["warehouse.sql"] ? STAR_TABLES : e.files ? ADS_TABLES : TABLES)] : undefined });

const Q = {
  columns: `
SELECT name, price
FROM products`,
  lamps: `
SELECT name, price
FROM products
WHERE category = 'Lamps'`,
  cheap: `
SELECT name, price
FROM products
WHERE price < 30`,
  dearest: `
SELECT name, price
FROM products
ORDER BY price DESC, name
LIMIT 3`,
  paidCount: `
SELECT COUNT(*) AS paid
FROM orders
WHERE status = 'paid'`,
  pieces: `
SELECT SUM(quantity) AS pieces
FROM lines`,
  where: `
SELECT name, price
FROM products
WHERE price <= 50 AND stock > 0
ORDER BY price, name`,
  unknown: `
SELECT id, name
FROM customers
WHERE city IS NULL
ORDER BY id`,
  elsewhere: `
SELECT id, name, city
FROM customers
WHERE city <> 'Lyon' OR city IS NULL
ORDER BY id`,
  group: `
SELECT category, COUNT(*) AS products, ROUND(AVG(price), 2) AS average
FROM products
GROUP BY category
HAVING COUNT(*) >= 2
ORDER BY average DESC, category`,
  join: `
SELECT products.name, SUM(lines.quantity) AS sold, SUM(lines.quantity * lines.price) AS revenue
FROM lines
JOIN products ON products.id = lines.product_id
JOIN orders ON orders.id = lines.order_id
WHERE orders.status = 'paid'
GROUP BY products.id
ORDER BY revenue DESC, products.name`,
  left: `
SELECT customers.id, customers.name, COUNT(orders.id) AS orders
FROM customers
LEFT JOIN orders ON orders.customer_id = customers.id AND orders.status = 'paid'
GROUP BY customers.id
ORDER BY orders DESC, customers.id`,
  amounts: `
SELECT order_id, SUM(quantity * lines.price) AS amount
FROM lines
JOIN orders ON orders.id = lines.order_id
WHERE orders.status = 'paid'
GROUP BY order_id`,
  twoSteps: `
WITH amounts AS (
  SELECT order_id, SUM(quantity * lines.price) AS amount
  FROM lines
  JOIN orders ON orders.id = lines.order_id
  WHERE orders.status = 'paid'
  GROUP BY order_id
)
SELECT COUNT(*) AS orders, ROUND(AVG(amount), 2) AS average, MAX(amount) AS largest
FROM amounts`,
  twiceBad: `
SELECT COUNT(*) AS orders, SUM(lines.quantity * lines.price) AS products, SUM(orders.delivery) AS delivery
FROM orders
JOIN lines ON lines.order_id = orders.id
WHERE orders.status = 'paid'`,
  twice: `
WITH amounts AS (
  SELECT order_id, SUM(quantity * price) AS amount
  FROM lines
  GROUP BY order_id
)
SELECT COUNT(*) AS orders, SUM(amounts.amount) AS products, SUM(orders.delivery) AS delivery
FROM orders
JOIN amounts ON amounts.order_id = orders.id
WHERE orders.status = 'paid'`,
  months: `
SELECT strftime('%Y-%m', orders.placed) AS month,
       COUNT(DISTINCT orders.id) AS orders,
       SUM(lines.quantity * lines.price) AS revenue
FROM orders
JOIN lines ON lines.order_id = orders.id
WHERE orders.status = 'paid'
  AND orders.placed >= '2026-01-01'
  AND orders.placed < '2026-04-01'
GROUP BY month
ORDER BY month`,
  cohorts: `
WITH firsts AS (
  SELECT customer_id, MIN(placed) AS placed, strftime('%Y-%m', MIN(placed)) AS month
  FROM orders
  WHERE status = 'paid'
  GROUP BY customer_id
)
SELECT firsts.month,
       COUNT(DISTINCT firsts.customer_id) AS customers,
       CASE WHEN firsts.month <= '2026-04' THEN COUNT(DISTINCT later.customer_id) END AS came_back
FROM firsts
LEFT JOIN orders AS later
  ON later.customer_id = firsts.customer_id
  AND later.status = 'paid'
  AND later.placed > firsts.placed
  AND julianday(date(later.placed)) - julianday(date(firsts.placed)) <= 60
GROUP BY firsts.month
ORDER BY firsts.month`,
  star: `SELECT COALESCE(products.family, 'unknown') AS shelf, SUM(sales.amount) AS revenue
FROM sales
LEFT JOIN products ON products.code = sales.code
  AND sales.day >= products.first_day
  AND (products.last_day IS NULL OR sales.day <= products.last_day)
GROUP BY shelf
ORDER BY revenue DESC, shelf`,
  returned: `
SELECT campaign,
       COUNT(DISTINCT orders.id) AS sent,
       ROUND(100.0 * COUNT(DISTINCT returns.order_id) / COUNT(DISTINCT orders.id), 1) AS came_back
FROM orders
LEFT JOIN returns ON returns.order_id = orders.id AND returns.back <= date(orders.sent, '+30 days')
WHERE orders.sent <= '2026-05-31'
GROUP BY campaign
ORDER BY came_back DESC, campaign`,
  lastVisit: `
WITH ranked AS (
  SELECT sales.id, sales.amount, visits.source,
         ROW_NUMBER() OVER (PARTITION BY sales.id ORDER BY visits.at DESC) AS place
  FROM sales
  LEFT JOIN visits ON visits.visitor = sales.visitor AND visits.at <= sales.at
)
SELECT COALESCE(source, 'unknown') AS channel, COUNT(*) AS sales, SUM(amount) AS revenue
FROM ranked
WHERE place = 1
GROUP BY channel
ORDER BY revenue DESC, channel`,
  spelled: `
SELECT LOWER(TRIM(source)) AS channel, SUM(orders) AS total
FROM orders_by_source
GROUP BY channel
ORDER BY total DESC, channel`,
  countries: `
SELECT CASE WHEN INSTR(name, '_') > 0
            THEN SUBSTR(name, 1, INSTR(name, '_') - 1)
            ELSE 'unknown' END AS country,
       SUM(spend) AS spend,
       ROUND(1.0 * SUM(spend) / SUM(clicks), 2) AS cost_per_click
FROM campaigns
GROUP BY country
ORDER BY spend DESC, country`,
  back: `
WITH buyers AS (
  SELECT customer_id, COUNT(*) AS orders
  FROM orders
  WHERE status = 'paid'
  GROUP BY customer_id
)
SELECT COUNT(*) AS customers,
       SUM(orders >= 2) AS came_back,
       ROUND(100.0 * SUM(orders >= 2) / COUNT(*), 1) AS share
FROM buyers`,
  best: `
WITH sales AS (
  SELECT products.category, products.name, SUM(lines.quantity) AS sold
  FROM lines
  JOIN products ON products.id = lines.product_id
  JOIN orders ON orders.id = lines.order_id
  WHERE orders.status = 'paid'
  GROUP BY products.id
), ranked AS (
  SELECT *, RANK() OVER (PARTITION BY category ORDER BY sold DESC) AS place
  FROM sales
)
SELECT category, name, sold
FROM ranked
WHERE place = 1
ORDER BY category, name`,
  change: `
WITH months AS (
  SELECT strftime('%Y-%m', orders.placed) AS month, SUM(lines.quantity * lines.price) AS revenue
  FROM orders
  JOIN lines ON lines.order_id = orders.id
  WHERE orders.status = 'paid'
  GROUP BY month
)
SELECT month, revenue,
       revenue - LAG(revenue) OVER (ORDER BY month) AS change,
       SUM(revenue) OVER (ORDER BY month) AS so_far
FROM months
ORDER BY month`,
  auditBad: `
SELECT customers.id, customers.name, SUM(lines.quantity * products.price) AS spent
FROM customers
JOIN orders ON orders.customer_id = customers.id
JOIN lines ON lines.order_id = orders.id
JOIN products ON products.id = lines.product_id
GROUP BY customers.name
ORDER BY spent DESC, customers.id
LIMIT 3`,
  audit: `
SELECT customers.id, customers.name, SUM(lines.quantity * lines.price) AS spent
FROM customers
JOIN orders ON orders.customer_id = customers.id
JOIN lines ON lines.order_id = orders.id
WHERE orders.status = 'paid'
GROUP BY customers.id
ORDER BY spent DESC, customers.id
LIMIT 3`,
  asleep: `
SELECT customers.id, customers.name, strftime('%Y-%m-%d', MAX(orders.placed)) AS last_day
FROM customers
JOIN orders ON orders.customer_id = customers.id
WHERE orders.status = 'paid'
GROUP BY customers.id
HAVING MAX(orders.placed) < '2026-04-01'
ORDER BY last_day, customers.id`,
  short: `
SELECT products.name, SUM(lines.quantity) AS sold, products.stock
FROM products
JOIN lines ON lines.product_id = products.id
JOIN orders ON orders.id = lines.order_id
WHERE orders.status = 'paid' AND orders.placed >= '2026-06-01'
GROUP BY products.id
HAVING sold > products.stock
ORDER BY products.name`,
  shares: `
WITH sales AS (
  SELECT products.category, SUM(lines.quantity * lines.price) AS revenue
  FROM lines
  JOIN products ON products.id = lines.product_id
  JOIN orders ON orders.id = lines.order_id
  WHERE orders.status = 'paid'
  GROUP BY products.category
)
SELECT category, revenue, ROUND(100.0 * revenue / (SELECT SUM(revenue) FROM sales), 1) AS share
FROM sales
ORDER BY revenue DESC, category`,
};
const but = (sql, ...pairs) => {
  let out = sql;
  for (const [from, to] of pairs) {
    if (!out.includes(from)) throw new Error("wrong answer not built: " + from);
    out = out.replace(from, to);
  }
  return out;
};

export const MODULE8 = {
  id: "sql-questions",
  title: "SQL: ask a database a question",
  summary: "From one table and its columns to window functions: choose, group, join, compare months — and see when a number that looks right is wrong.",
  recap: "On mobile: SQL from Python. Here: you write the queries yourself, on the database of a small shop. You only need Module 0 to start.",
  exercises: [
    ex({
      id: "py8.first-columns",
      kind: "program",
      title: "Choose the columns",
      mobile: ["py-sql-1"],
      concepts: ["sql-queries"],
      goal: "Read a table, and keep only the columns you need.",
      instructions: [
        "A database keeps its data in tables. A table looks like a sheet: rows and columns. SQL is the language to ask it questions.",
        "You write only between the two groups of three quotes. The Python around them opens the shop's database and shows the answer.",
        "Run the start code: SELECT * gives every column of products. Now keep two columns only: the name and the price, in this order.",
      ],
      starter: one("SELECT *\nFROM products"),
      solution: one(Q.columns),
      tests: tests(`
def _expected(s):
    return [(p.name, p.price) for p in s.products]${ANY}`, `
def test_example():
    """The name and the price of the nine products."""
    s = _example()
    _any(QUERY, s, _expected(s), ${cols("name", "price")})

def test_new_data():
    """The same question to other shops, different at every test run."""
${NEW("QUERY", "_expected", cols("name", "price")).replace("_check", "_any")}`),
      wrong: [but(Q.columns, ["name, price", "price, name"]), but(Q.columns, ["name, price", "name"]), but(Q.columns, ["products", "lines"])].map(one),
      hints: ["The star means “every column”. Put the names of two columns in its place.", "A comma goes between the two names.", "SELECT name, price"],
      docs: [["SELECT … FROM …", "SELECT says which columns, FROM says which table."], ["Capital letters", "SELECT or select: SQL reads both. Capitals help people see its words."]],
      takeaway: "SELECT chooses the columns. Ask only for what you need: the answer is easier to read.",
      skill: "python.sql-queries.read",
    }),
    ex({
      id: "py8.first-rows",
      kind: "program",
      title: "Keep some rows",
      mobile: ["py-sql-1"],
      concepts: ["sql-queries"],
      goal: "Keep only the rows that match, with a text, then with a number.",
      instructions: [
        "WHERE goes after FROM. It keeps the rows for which something is true: WHERE city = 'Lyon' keeps the customers in Lyon.",
        "A text goes between single quotes, written exactly as in the table. A number has no quotes.",
        "LAMPS: the name and the price of the products of the category Lamps.",
        "CHEAP: the name and the price of the products that cost less than 30.",
      ],
      starter: several({ LAMPS: "SELECT name, price\nFROM products", CHEAP: "SELECT name, price\nFROM products" }),
      solution: several({ LAMPS: Q.lamps, CHEAP: Q.cheap }),
      tests: tests(`
def _lamps(s):
    return [(p.name, p.price) for p in s.products if p.category == "Lamps"]

def _cheap(s):
    return [(p.name, p.price) for p in s.products if p.price < 30]${ANY}`, `
def test_lamps():
    """LAMPS gives the lamps, and nothing else."""
    s = _example()
    _any(LAMPS, s, _lamps(s), ${cols("name", "price")})

def test_cheap():
    """CHEAP gives the products under 30. A product at exactly 30 is not one of them."""
    s = _example()
    _any(CHEAP, s, _cheap(s), ${cols("name", "price")})

def test_new_data():
    """Both questions to other shops, different at every test run."""
    for i in range(4):
        s = _shop(SEED + i)
        _any(LAMPS, s, _lamps(s), ${cols("name", "price")})
        _any(CHEAP, s, _cheap(s), ${cols("name", "price")})`),
      wrong: [several({ LAMPS: Q.lamps, CHEAP: but(Q.cheap, ["< 30", "<= 30"]) }), several({ LAMPS: but(Q.lamps, ["'Lamps'", "'lamps'"]), CHEAP: Q.cheap }), several({ LAMPS: Q.lamps, CHEAP: but(Q.cheap, ["< 30", "> 30"]) }), several({ LAMPS: Q.cheap, CHEAP: Q.cheap })],
      hints: ["Add one line at the end of each query. It starts with WHERE.", "LAMPS looks at the column category, CHEAP at the column price.", "WHERE category = 'Lamps' and WHERE price < 30"],
      docs: [["WHERE", "Keeps the rows for which the comparison is true."], ["Comparing", "= equal, <> different, < smaller, > greater, <= and >= accept the number itself."]],
      takeaway: "SELECT chooses columns, WHERE chooses rows.",
      skill: "python.sql-queries.read",
    }),
    ex({
      id: "py8.first-order",
      kind: "program",
      title: "The three most expensive products",
      mobile: ["py-sql-1"],
      concepts: ["sql-queries"],
      goal: "Sort the rows, and keep the first ones.",
      instructions: [
        "Without an order, a database may give its rows in any order. ORDER BY price sorts from the smallest to the largest. ORDER BY price DESC starts with the largest.",
        "LIMIT 3 keeps the first three rows. It is always the last line.",
        "Give the name and the price of the three most expensive products, the most expensive first. For the same price, use the alphabetical order of the names: write a comma, then name.",
      ],
      starter: one("SELECT name, price\nFROM products\nORDER BY price"),
      solution: one(Q.dearest),
      tests: tests(`
def _expected(s):
    return sorted([(p.name, p.price) for p in s.products], key=lambda row: (-row[1], row[0]))[:3]`, `
def test_example():
    """The three most expensive products, in order."""
    s = _example()
    _check(QUERY, s, _expected(s), ${cols("name", "price")})

def test_same_price():
    """Two products at the same price come in alphabetical order."""
    s = _open(customers=[], orders=[], lines=[], products=[(1, "Wine rack", "Storage", 60, 1), (2, "Cork board", "Storage", 60, 1), (3, "Oak box", "Storage", 12, 1), (4, "Birch desk", "Tables", 90, 1)])
    _check(QUERY, s, [("Birch desk", 90), ("Cork board", 60), ("Wine rack", 60)], ${cols("name", "price")})

def test_new_data():
    """The same question to other shops, different at every test run."""
${NEW("QUERY", "_expected", cols("name", "price"))}`),
      wrong: [but(Q.dearest, [" DESC", ""]), but(Q.dearest, ["\nLIMIT 3", ""]), but(Q.dearest, ["price DESC, name", "price DESC, name DESC"]), but(Q.dearest, ["price DESC, name", "name, price DESC"])].map(one),
      hints: ["DESC goes just after price. It is short for “descending”.", "ORDER BY price DESC, name sorts by price, and uses the name only when two prices are the same.", "ORDER BY price DESC, name — then, on the next line, LIMIT 3"],
      docs: [["ORDER BY", "Sorts. DESC: largest first. A second column, after a comma, decides between equal rows."], ["LIMIT", "Keeps the first rows. Sort first: without ORDER BY, “the first three” means nothing."]],
      takeaway: "Sort, then cut: a top 3 is ORDER BY and LIMIT together.",
      skill: "python.sql-queries.read",
    }),
    ex({
      id: "py8.first-count",
      kind: "program",
      title: "Count and add up",
      mobile: ["py-sql-1"],
      concepts: ["sql-queries"],
      goal: "Get one number from many rows.",
      instructions: [
        "COUNT(*) counts the rows. SUM(price) adds up a column. The answer is one row, with one number.",
        "AS gives a name to the result: COUNT(*) AS customers.",
        "PAID: how many orders are paid? The table is orders, and its column status holds paid or cancelled. Call the result paid.",
        "PIECES: how many pieces are there in all the lines? The table is lines, and its column is quantity. Call the result pieces.",
      ],
      starter: several({ PAID: "SELECT *\nFROM orders", PIECES: "SELECT *\nFROM lines" }),
      solution: several({ PAID: Q.paidCount, PIECES: Q.pieces }),
      tests: tests(`
def _count(s):
    return [(len(_paid(s)),)]

def _pieces(s):
    return [(sum(l.quantity for l in s.lines),)]

def _name(query, s, name):
    got = s.db.execute(query).description[0][0]
    assert got.lower() == name, f"The result is called {got}. Write AS {name} after the calculation."`, `
def test_paid():
    """PAID counts the paid orders, and calls the number paid."""
    s = _example()
    _check(PAID, s, _count(s), "paid")
    _name(PAID, s, "paid")

def test_pieces():
    """PIECES adds up the quantities, and calls the total pieces."""
    s = _example()
    _check(PIECES, s, _pieces(s), "pieces")
    _name(PIECES, s, "pieces")

def test_new_data():
    """Both questions to other shops, different at every test run."""
    for i in range(4):
        s = _shop(SEED + i)
        _check(PAID, s, _count(s), "paid")
        _check(PIECES, s, _pieces(s), "pieces")`),
      wrong: [several({ PAID: but(Q.paidCount, ["\nWHERE status = 'paid'", ""]), PIECES: Q.pieces }), several({ PAID: Q.paidCount, PIECES: but(Q.pieces, ["SUM(quantity)", "COUNT(*)"]) }), several({ PAID: Q.paidCount, PIECES: but(Q.pieces, ["SUM(quantity)", "COUNT(quantity)"]) }), several({ PAID: but(Q.paidCount, [" AS paid", ""]), PIECES: Q.pieces })],
      hints: ["Put the calculation in the place of the star.", "PAID needs a WHERE too: status = 'paid'.", "SELECT COUNT(*) AS paid FROM orders WHERE status = 'paid' — and SELECT SUM(quantity) AS pieces FROM lines"],
      docs: [["COUNT(*), SUM(…), AVG(…), MIN(…), MAX(…)", "Count, add up, average, smallest, largest."], ["AS", "The name of the column in the answer."]],
      takeaway: "COUNT(*) counts rows; SUM adds what is in them. A line with 4 pieces is one row.",
      skill: "python.sql-queries.read",
    }),
    ex({
      id: "py8.select-where",
      kind: "program",
      title: "What can we sell today?",
      mobile: ["py-sql-1"],
      concepts: ["sql-queries", "sql-from-python"],
      goal: "Choose columns, keep some rows, and put them in order.",
      instructions: [
        "Now everything in one query: columns, rows and order. As before, you write between the triple quotes.",
        "A customer wants a present for at most €50. Give the name and the price of each product that costs €50 or less and is in stock (stock is more than 0).",
        "Cheapest first. For the same price, in the alphabetical order of the names.",
      ],
      starter: one("SELECT name, price, stock\nFROM products"),
      solution: one(Q.where),
      tests: tests(`
def _expected(s):
    rows = [(p.name, p.price) for p in s.products if p.price <= 50 and p.stock is not None and p.stock > 0]
    return sorted(rows, key=lambda row: (row[1], row[0]))`, `
def test_example():
    """In the shop of the exercise, the right products come in the right order."""
    s = _example()
    _check(QUERY, s, _expected(s), ${cols("name", "price")})

def test_limits():
    """A product at exactly 50 is kept; one at 51, or with a stock of 0, is not."""
    s = _open(customers=[], orders=[], lines=[], products=[(1, "Fifty", "Lamps", 50, 1), (2, "Fifty-one", "Lamps", 51, 9), (3, "Sold out", "Lamps", 10, 0), (4, "Made to order", "Lamps", 20, None)])
    _check(QUERY, s, [("Fifty", 50)], ${cols("name", "price")})

def test_new_data():
    """Other shops, different at every test run, with products at the same price."""
${NEW("QUERY", "_expected", cols("name", "price"))}`),
      wrong: [but(Q.where, ["<= 50", "< 50"]), but(Q.where, [" AND stock > 0", ""]), but(Q.where, ["ORDER BY price, name", "ORDER BY price DESC, name"]), but(Q.where, ["ORDER BY price, name", "ORDER BY name"]), but(Q.where, ["name, price\n", "name, price, stock\n"]), but(Q.where, ["AND", "OR"])].map(one),
      hints: [
        "A query says three things in this order: SELECT the columns, FROM the table, WHERE the rows to keep.",
        "Two conditions together: WHERE price <= 50 AND stock > 0.",
        "ORDER BY goes last. Two columns give the second one the ties: ORDER BY price, name.",
      ],
      docs: [["SELECT … FROM … WHERE … ORDER BY …", "Always in this order. SELECT chooses columns, WHERE keeps rows, ORDER BY sorts. Without ORDER BY, the database may give the rows in any order."], ["Comparing", "= equal, <> different, <, <=, >, >=. A text goes between single quotes: 'Lamps'."]],
      takeaway: "Columns after SELECT, rows after WHERE, order after ORDER BY.",
      skill: "python.sql-queries.write",
    }),
    ex({
      id: "py8.null",
      kind: "program",
      title: "Not known is not a value",
      concepts: ["sql-queries", "data-validation"],
      goal: "Find rows where a value is missing — and stop losing them without noticing.",
      instructions: [
        "Some customers never told us their city. The database then holds NULL, which means “not known”.",
        "UNKNOWN: the id and name of the customers whose city is not known, by id.",
        "ELSEWHERE: the team in Lyon meets its customers in person, and everybody else gets a letter. Give the id, name and city of every customer who is not known to be in Lyon — those without a city too — by id.",
      ],
      starter: several({ UNKNOWN: "SELECT id, name\nFROM customers\nWHERE city = NULL\nORDER BY id", ELSEWHERE: "SELECT id, name, city\nFROM customers\nWHERE city <> 'Lyon'\nORDER BY id" }),
      solution: several({ UNKNOWN: Q.unknown, ELSEWHERE: Q.elsewhere }),
      tests: tests(`
def _unknown(s):
    return sorted((c.id, c.name) for c in s.customers if c.city is None)

def _elsewhere(s):
    return [(c.id, c.name, c.city) for c in sorted(s.customers, key=lambda c: c.id) if c.city != "Lyon"]`, `
def test_unknown():
    """UNKNOWN gives the customers without a city."""
    s = _example()
    _check(UNKNOWN, s, _unknown(s), ${cols("id", "name")})

def test_elsewhere():
    """ELSEWHERE gives the customers of other cities and those without a city."""
    s = _example()
    _check(ELSEWHERE, s, _elsewhere(s), ${cols("id", "name", "city")})

def test_new_data():
    """Both queries, on other customers (different at every test run)."""
    for i in range(4):
        s = _shop(SEED + i)
        _check(UNKNOWN, s, _unknown(s), ${cols("id", "name")})
        _check(ELSEWHERE, s, _elsewhere(s), ${cols("id", "name", "city")})`),
      wrong: [
        { UNKNOWN: but(Q.unknown, ["IS NULL", "= ''"]), ELSEWHERE: Q.elsewhere },
        { UNKNOWN: Q.unknown, ELSEWHERE: but(Q.elsewhere, [" OR city IS NULL", ""]) },
        { UNKNOWN: Q.unknown, ELSEWHERE: but(Q.elsewhere, ["city <> 'Lyon' OR ", ""]) },
        { UNKNOWN: Q.unknown, ELSEWHERE: but(Q.elsewhere, ["IS NULL", "= NULL"]) },
        { UNKNOWN: but(Q.unknown, ["IS NULL", "IS NOT NULL"]), ELSEWHERE: Q.elsewhere },
      ].map(several),
      hints: [
        "Run the start code: no error, and no unknown city. Is NULL equal to NULL? SQL answers: not known.",
        "To ask if a value is missing, write city IS NULL (or IS NOT NULL).",
        "city <> 'Lyon' is not true when city is NULL, so the row is lost. Add those rows: … OR city IS NULL.",
      ],
      docs: [["NULL", "A value that is not known. Every comparison with it (=, <>, <) gives “not known”, and WHERE keeps a row only when the answer is yes."], ["IS NULL, IS NOT NULL", "The two questions that work on a missing value."]],
      takeaway: "WHERE with <> silently drops the rows where the value is missing.",
      skill: "python.sql-queries.write",
      objectives: { test_elsewhere: "python.data-validation.write" },
    }),
    ex({
      id: "py8.group",
      kind: "program",
      title: "One row per category",
      concepts: ["sql-queries"],
      goal: "Turn many rows into a few: count, average, and keep only the groups that matter.",
      instructions: [
        "For each category of products, give its name, its number of products and the average price, rounded to 2 decimals.",
        "An average over one product says little: keep only the categories with at least 2 products.",
        "Highest average first. For the same average, in the alphabetical order of the categories.",
      ],
      starter: one("SELECT category, COUNT(*) AS products\nFROM products"),
      solution: one(Q.group),
      tests: tests(`
def _expected(s):
    prices = {}
    for p in s.products:
        prices.setdefault(p.category, []).append(p.price)
    rows = [(c, len(ps), _round(sum(ps) / len(ps), 2)) for c, ps in prices.items() if len(ps) >= 2]
    return sorted(rows, key=lambda row: (-row[2], row[0]))`, `
def test_example():
    """In the shop of the exercise: each category once, with its count and its average price."""
    s = _example()
    _check(QUERY, s, _expected(s), ${cols("category", "number of products", "average price")})

def test_small_groups():
    """A category with one product is left out; one with exactly two is kept; two products at the same price both count."""
    s = _open(customers=[], orders=[], lines=[], products=[(1, "A", "One", 90, 1), (2, "B", "Two", 10, None), (3, "C", "Two", 15, 0), (4, "D", "Three", 10, 1), (5, "E", "Three", 10, 1), (6, "F", "Three", 40, 1)])
    _check(QUERY, s, [("Three", 3, 20), ("Two", 2, 12.5)], ${cols("category", "number of products", "average price")})

def test_new_data():
    """Other shops, different at every test run."""
${NEW("QUERY", "_expected", cols("category", "number of products", "average price"))}`),
      wrong: [but(Q.group, ["HAVING COUNT(*) >= 2\n", ""]), but(Q.group, [">= 2", "> 2"]), but(Q.group, ["COUNT(*) AS", "COUNT(stock) AS"]), but(Q.group, ["average DESC", "average"]), but(Q.group, ["AVG(price)", "AVG(DISTINCT price)"]), but(Q.group, ["ROUND(AVG(price), 2)", "SUM(price) / COUNT(*)"])].map(one),
      hints: [
        "The start code gives one row for the whole table. GROUP BY category gives one row per category.",
        "The average is AVG(price), and ROUND(AVG(price), 2) keeps two decimals.",
        "WHERE looks at products, before the groups exist. To keep groups, use HAVING COUNT(*) >= 2, after GROUP BY.",
      ],
      docs: [["GROUP BY", "Puts the rows with the same value together. The result has one row per group; COUNT, SUM, AVG, MIN and MAX work inside each group."], ["WHERE or HAVING?", "WHERE keeps rows before grouping. HAVING keeps groups after it."], ["AS", "Gives a name to a column, which ORDER BY can use."]],
      takeaway: "WHERE chooses rows, GROUP BY makes groups, HAVING chooses groups.",
      skill: "python.sql-queries.write",
    }),
    ex({
      id: "py8.predict",
      kind: "questions",
      files: undefined,
      title: "Say the result before you run it",
      concepts: ["sql-queries"],
      goal: "Read a query like the database does: rows first, then groups, then columns.",
      instructions: ["Read the table and answer. Nothing runs here: work it out."],
      code: `products
id | name          | category | price | stock
 1 | Oak lamp      | Lamps    |    24 |    12
 2 | Paper lantern | Lamps    |    12 |     0
 3 | Pine shelf    | Storage  |    35 |  NULL
 4 | Oak box       | Storage  |    12 |    30`,
      questions: [
        { id: "q_count", prompt: "SELECT COUNT(*), COUNT(stock) FROM products", options: ["4 and 2", "4 and 4", "3 and 3", "4 and 3"], answer: 3, explain: "COUNT(*) counts rows. COUNT(stock) counts the rows where stock is known: 0 is known, NULL is not.", skill: "python.sql-queries.interpret" },
        { id: "q_not", prompt: "SELECT name FROM products WHERE stock <> 0", options: ["Oak lamp and Oak box", "Oak lamp, Pine shelf and Oak box", "Pine shelf only", "All four products"], answer: 0, explain: "For Pine shelf, NULL <> 0 is “not known”, so WHERE does not keep it.", skill: "python.sql-queries.interpret" },
        { id: "q_rows", prompt: "SELECT category, SUM(price) FROM products WHERE price < 30 GROUP BY category. How many rows, and what is the sum for Storage?", options: ["Two rows, and 47 for Storage", "One row: Storage has a product that costs more than 30", "Two rows, and 12 for Storage", "Three rows, one per product"], answer: 2, explain: "WHERE runs first and drops Pine shelf (35). Two categories are left, and Storage only holds Oak box.", skill: "python.sql-queries.interpret" },
        { id: "q_having", prompt: "SELECT category FROM products GROUP BY category HAVING MAX(price) < 30", options: ["Lamps and Storage", "Lamps", "Storage", "An error: HAVING needs COUNT"], answer: 1, explain: "HAVING looks at each whole group. The highest price is 24 for Lamps and 35 for Storage.", skill: "python.sql-queries.interpret" },
        { id: "q_avg", prompt: "SELECT AVG(stock) FROM products", options: ["10.5, the total of 42 shared by 4 products", "An error, because one stock is missing", "NULL, because one stock is missing", "14, the total of 42 shared by 3 products"], answer: 3, explain: "AVG leaves NULL out of the total and out of the count. If a missing stock means 0 for you, say it: AVG(COALESCE(stock, 0)) gives 10.5.", skill: "python.sql-queries.interpret" },
        { id: "q_limit", prompt: "SELECT name FROM products ORDER BY price LIMIT 1. Two products cost €12. What do you get?", options: ["Both products at €12", "One of the two, and nothing says which one", "Always Paper lantern, since it was added first", "An error: the first place is shared"], answer: 1, explain: "LIMIT 1 gives one row. When the order leaves a tie, the choice is up to the database. Add a second column to ORDER BY.", skill: "python.sql-queries.interpret" },
      ],
      hints: ["The database works in this order: FROM, WHERE, GROUP BY, HAVING, SELECT, ORDER BY, LIMIT.", "A comparison with NULL never says yes.", "COUNT(column), SUM and AVG leave NULL out."],
      docs: [["Order of work", "FROM finds the rows, WHERE keeps some, GROUP BY makes groups, HAVING keeps some groups, SELECT computes the columns, ORDER BY sorts, LIMIT cuts."]],
      takeaway: "Read a query in the order the database works, not from top to bottom.",
    }),
    ex({
      id: "py8.join",
      kind: "program",
      title: "What did each product bring in?",
      concepts: ["sql-joins", "sql-queries"],
      goal: "Bring together facts that live in three tables.",
      instructions: [
        "The name of a product is in products. The quantity and the price paid are in lines. Whether the order was paid is in orders.",
        "For each product sold in paid orders, give its name, the quantity sold and the revenue: quantity × the price paid that day.",
        "Highest revenue first. For the same revenue, in the alphabetical order of the names.",
      ],
      starter: one("SELECT products.name, lines.quantity, lines.price\nFROM lines\nJOIN products ON products.id = lines.product_id"),
      solution: one(Q.join),
      tests: tests(`
def _expected(s):
    paid = _lines_of(s, _paid(s))
    rows = []
    for p in s.products:
        mine = [l for l in paid if l.product_id == p.id]
        if mine:
            rows.append((p.name, sum(l.quantity for l in mine), _money(mine)))
    return sorted(rows, key=lambda row: (-row[2], row[0]))`, `
def test_example():
    """In the shop of the exercise: quantity and revenue of each product sold."""
    s = _example()
    _check(QUERY, s, _expected(s), ${cols("name", "quantity", "revenue")})

def test_cancelled():
    """A cancelled order brings in nothing."""
    s = _open(customers=[(1, "Ada Lund", "Lyon")], products=[(1, "Oak lamp", "Lamps", 24, 5), (2, "Oak box", "Storage", 12, 5)],
              orders=[(1, 1, "2026-01-05 10:00", "paid", 5), (2, 1, "2026-01-06 10:00", "cancelled", 5)], lines=[(1, 1, 2, 24), (2, 1, 1, 24), (2, 2, 3, 12)])
    _check(QUERY, s, [("Oak lamp", 2, 48)], ${cols("name", "quantity", "revenue")})

def test_price_of_the_day():
    """Revenue uses the price paid, even when today's price is another one."""
    s = _open(customers=[(1, "Ada Lund", "Lyon")], products=[(1, "Oak lamp", "Lamps", 30, 5)],
              orders=[(1, 1, "2026-01-05 10:00", "paid", 0), (2, 1, "2026-02-05 10:00", "paid", 0)], lines=[(1, 1, 1, 20), (2, 1, 2, 24)])
    _check(QUERY, s, [("Oak lamp", 3, 68)], ${cols("name", "quantity", "revenue")})

def test_new_data():
    """Other shops, different at every test run."""
${NEW("QUERY", "_expected", cols("name", "quantity", "revenue"))}`),
      wrong: [but(Q.join, ["WHERE orders.status = 'paid'\n", ""]), but(Q.join, ["quantity * lines.price", "quantity * products.price"]), but(Q.join, ["SUM(lines.quantity) AS", "COUNT(*) AS"]), but(Q.join, ["SUM(lines.quantity * lines.price)", "SUM(lines.quantity) * lines.price"]), but(Q.join, ["products.id = lines.product_id", "products.id = lines.order_id"]), but(Q.join, ["revenue DESC", "sold DESC"])].map(one),
      hints: [
        "JOIN … ON says which rows go together. Add a second one: JOIN orders ON orders.id = lines.order_id.",
        "Keep paid orders with WHERE orders.status = 'paid', then make one group per product: GROUP BY products.id.",
        "In each group: SUM(lines.quantity), and SUM(lines.quantity * lines.price) for the revenue. Multiply inside the SUM.",
      ],
      docs: [["JOIN … ON", "Puts next to each row of one table the rows of another one that match the condition. A row without a match disappears."], ["table.column", "Says which table a column comes from. Two tables here have a column price, and three have an id."], ["GROUP BY the id", "Two products could have the same name. Their ids are always different."]],
      takeaway: "Join on the ids, multiply before you add, and choose the price that was paid.",
      skill: "python.sql-joins.write",
    }),
    ex({
      id: "py8.left-join",
      kind: "program",
      title: "Those who never ordered",
      concepts: ["sql-joins", "data-validation"],
      goal: "Keep the rows without a match: a zero is an answer too.",
      instructions: [
        "Give the id and name of every customer, with their number of paid orders. A customer without a paid order must appear, with 0.",
        "Two customers can have the same name: they are two rows.",
        "Most orders first. For the same number, by customer id.",
      ],
      starter: one("SELECT customers.id, customers.name, COUNT(*) AS orders\nFROM customers\nJOIN orders ON orders.customer_id = customers.id\nWHERE orders.status = 'paid'\nGROUP BY customers.id"),
      solution: one(Q.left),
      tests: tests(`
def _expected(s):
    rows = [(c.id, c.name, sum(o.customer_id == c.id for o in _paid(s))) for c in s.customers]
    return sorted(rows, key=lambda row: (-row[2], row[0]))`, `
def test_example():
    """In the shop of the exercise: every customer, with the number of paid orders."""
    s = _example()
    _check(QUERY, s, _expected(s), ${cols("id", "name", "number of orders")})

def test_never_ordered():
    """A customer who never ordered is in the list, with 0 and not 1."""
    s = _open(customers=[(1, "Ada Lund", "Lyon"), (2, "Emil Berg", None)], products=[], lines=[], orders=[(1, 1, "2026-01-05 10:00", "paid", 0)])
    _check(QUERY, s, [(1, "Ada Lund", 1), (2, "Emil Berg", 0)], ${cols("id", "name", "number of orders")})

def test_only_cancelled():
    """A customer who cancelled the only order is in the list, with 0."""
    s = _open(customers=[(1, "Ada Lund", "Lyon"), (2, "Emil Berg", None)], products=[], lines=[], orders=[(1, 1, "2026-01-05 10:00", "cancelled", 0), (2, 2, "2026-01-05 10:00", "paid", 0)])
    _check(QUERY, s, [(2, "Emil Berg", 1), (1, "Ada Lund", 0)], ${cols("id", "name", "number of orders")})

def test_new_data():
    """Other shops, different at every test run."""
${NEW("QUERY", "_expected", cols("id", "name", "number of orders"))}`),
      wrong: [but(Q.left, ["LEFT JOIN", "JOIN"]), but(Q.left, ["COUNT(orders.id)", "COUNT(*)"]), but(Q.left, [" AND orders.status = 'paid'", "\nWHERE orders.status = 'paid'"]), but(Q.left, [" AND orders.status = 'paid'", "\nWHERE orders.status = 'paid' OR orders.id IS NULL"]), but(Q.left, [" AND orders.status = 'paid'", ""]), but(Q.left, ["GROUP BY customers.id", "GROUP BY customers.name"])].map(one),
      hints: [
        "JOIN drops the customers without an order. LEFT JOIN keeps every row of the first table, with NULL when nothing matches.",
        "Now COUNT(*) says 1 for them: it counts the row. COUNT(orders.id) counts the orders that exist.",
        "WHERE orders.status = 'paid' runs after the join and drops the NULL rows again. Put this condition in the ON: … AND orders.status = 'paid'.",
      ],
      docs: [["LEFT JOIN", "Keeps every row of the left table. When nothing matches, the columns of the right table are NULL."], ["ON or WHERE?", "A condition in ON says what counts as a match. A condition in WHERE runs afterwards and removes rows, also the ones LEFT JOIN had kept."]],
      takeaway: "After a LEFT JOIN, a condition on the right table belongs in ON.",
      skill: "python.sql-joins.write",
      objectives: { test_only_cancelled: "python.data-validation.write" },
    }),
    ex({
      id: "py8.two-steps",
      kind: "program",
      title: "How much is an average order?",
      concepts: ["sql-queries", "sql-joins"],
      goal: "Answer a question that needs two steps: first a small table, then a question about it.",
      instructions: [
        "An order has several lines, and no table holds its amount. So you need two steps: the amount of each order, then the average of these amounts.",
        "The start code does the first step: one row per paid order, with its amount. Run it and look.",
        "Give a name to this query with WITH amounts AS ( … ). Then write a second query that reads FROM amounts, as if it were a table.",
        "The result is one row: the number of paid orders, the average amount rounded to two decimals, and the largest amount.",
      ],
      starter: one(Q.amounts),
      solution: one(Q.twoSteps),
      tests: tests(`
def _expected(s):
    amounts = [_money([l for l in s.lines if l.order_id == o.id]) for o in _paid(s)]
    return [(len(amounts), _round(sum(amounts) / len(amounts), 2), max(amounts))]`, `
def test_two_orders():
    """An order of three lines (60) and one of a single line (20): 40 on average, and not 20."""
    s = _open(customers=[(1, "Ada Lund", "Lyon")], products=[(i, f"Product {i}", "Lamps", 20, 5) for i in (1, 2, 3)],
              orders=[(1, 1, "2026-01-05 10:00", "paid", 5), (2, 1, "2026-01-06 10:00", "paid", 5)], lines=[(1, 1, 1, 20), (1, 2, 1, 20), (1, 3, 1, 20), (2, 1, 1, 20)])
    _check(QUERY, s, [(2, 40, 60)], ${cols("orders", "average", "largest")})

def test_cancelled():
    """A cancelled order does not count, even when it is the largest."""
    s = _open(customers=[(1, "Ada Lund", "Lyon")], products=[(1, "Oak lamp", "Lamps", 24, 5)],
              orders=[(1, 1, "2026-01-05 10:00", "paid", 5), (2, 1, "2026-01-06 10:00", "cancelled", 5)], lines=[(1, 1, 2, 24), (2, 1, 9, 24)])
    _check(QUERY, s, [(1, 48, 48)], ${cols("orders", "average", "largest")})

def test_example():
    """In the shop of the exercise."""
    s = _example()
    _check(QUERY, s, _expected(s), ${cols("orders", "average", "largest")})

def test_new_data():
    """Other shops, different at every test run."""
${NEW("QUERY", "_expected", cols("orders", "average", "largest"))}`),
      wrong: [
        `SELECT COUNT(*), ROUND(AVG(quantity * lines.price), 2), MAX(quantity * lines.price)\nFROM lines\nJOIN orders ON orders.id = lines.order_id\nWHERE orders.status = 'paid'`,
        `SELECT COUNT(DISTINCT order_id), ROUND(AVG(quantity * lines.price), 2), MAX(quantity * lines.price)\nFROM lines\nJOIN orders ON orders.id = lines.order_id\nWHERE orders.status = 'paid'`,
        but(Q.twoSteps, ["  WHERE orders.status = 'paid'\n", ""]),
        but(Q.twoSteps, ["SUM(quantity * lines.price)", "SUM(lines.price)"]),
        but(Q.twoSteps, ["ROUND(AVG(amount), 2)", "SUM(amount) / COUNT(*)"]),
        but(Q.twoSteps, ["COUNT(*) AS orders, ROUND(AVG(amount), 2) AS average, MAX(amount) AS largest\nFROM amounts", "COUNT(*) AS orders, ROUND(AVG(amount), 2) AS average, MAX(amount) AS largest\nFROM amounts\nGROUP BY order_id"]),
      ].map(one),
      hints: [
        "AVG(quantity * price) without the first step gives the average line, and not the average order.",
        "Put WITH amounts AS ( before the start query, and ) after it. The name amounts now works like a table, with two columns: order_id and amount.",
        "Under the closing bracket: SELECT COUNT(*), ROUND(AVG(amount), 2), MAX(amount) FROM amounts. There is no comma or semicolon between the two parts.",
      ],
      docs: [["WITH name AS ( … )", "Gives a name to a query, for the query that follows. Nothing is saved in the database. It is also called a common table expression, or CTE."], ["Other ways", "A query in brackets after FROM does the same: this is a subquery. WITH reads from top to bottom, and is easier to check step by step."]],
      takeaway: "When a question holds two calculations, such as the average of a sum, write two steps. Run the first one alone, look at it, then ask your question.",
      skill: "python.sql-queries.write",
    }),
    ex({
      id: "py8.counted-twice",
      kind: "debug",
      title: "Repair: the delivery that was counted twice",
      concepts: ["sql-joins", "reviewing-generated-code"],
      goal: "A join can repeat rows. Find which total it makes too high, and repair it.",
      instructions: [
        "The report must have one row for all paid orders: the number of orders, the revenue of the products, and the delivery that customers paid.",
        "It runs without an error and has been sent every month. The accountant finds a much smaller amount for delivery.",
        "Find why, and repair the query. The three numbers must be right.",
      ],
      starter: one(Q.twiceBad),
      solution: one(Q.twice),
      tests: tests(`
def _expected(s):
    paid = _paid(s)
    return [(len(paid), _money(_lines_of(s, paid)), sum(o.delivery for o in paid))]`, `
def test_one_order():
    """One order of three products, with a delivery of 5: one order, and 5 for delivery."""
    s = _open(customers=[(1, "Ada Lund", "Lyon")], products=[(i, f"Product {i}", "Lamps", 10, 5) for i in (1, 2, 3)],
              orders=[(1, 1, "2026-01-05 10:00", "paid", 5)], lines=[(1, 1, 1, 10), (1, 2, 1, 10), (1, 3, 2, 10)])
    _check(QUERY, s, [(1, 40, 5)], ${cols("orders", "products", "delivery")})

def test_same_delivery():
    """Two orders that each paid 5 for delivery make 10."""
    s = _open(customers=[(1, "Ada Lund", "Lyon")], products=[(1, "Oak lamp", "Lamps", 10, 5), (2, "Oak box", "Storage", 12, 5)],
              orders=[(1, 1, "2026-01-05 10:00", "paid", 5), (2, 1, "2026-01-06 10:00", "paid", 5), (3, 1, "2026-01-07 10:00", "cancelled", 5)], lines=[(1, 1, 1, 10), (2, 1, 1, 10), (2, 2, 1, 12), (3, 1, 1, 10)])
    _check(QUERY, s, [(2, 32, 10)], ${cols("orders", "products", "delivery")})

def test_new_data():
    """Other shops, different at every test run."""
${NEW("QUERY", "_expected", cols("orders", "products", "delivery"))}`),
      wrong: [but(Q.twiceBad, ["COUNT(*)", "COUNT(DISTINCT orders.id)"], ["SUM(orders.delivery)", "SUM(DISTINCT orders.delivery)"]), but(Q.twiceBad, ["COUNT(*)", "COUNT(DISTINCT orders.id)"]), but(Q.twice, ["\nWHERE orders.status = 'paid'", ""]), but(Q.twiceBad, ["COUNT(*)", "COUNT(DISTINCT orders.id)"], ["SUM(orders.delivery)", "5 * COUNT(DISTINCT orders.id)"])].map(one),
      hints: [
        "Remove the SUM and COUNT, and look at the joined rows of order 1: how many times is its delivery there?",
        "An order with three lines gives three rows, so its delivery is added three times. SUM(DISTINCT …) is no repair: two orders can both pay 5.",
        "First make one row per order: WITH amounts AS (SELECT order_id, SUM(quantity * price) AS amount FROM lines GROUP BY order_id). Then join orders to amounts.",
      ],
      docs: [["A join repeats rows", "One order and its three lines make three rows, and everything from the order is there three times. Adding up a column of the order then counts it three times."], ["WITH name AS ( … )", "Gives a name to a first query, which the next one uses like a table."]],
      takeaway: "Before you add up after a join, ask: how many rows does one order have now?",
      skill: "python.sql-joins.debug",
    }),
    ex({
      id: "py8.months",
      kind: "program",
      title: "The first quarter, up to the last evening",
      concepts: ["sql-analysis", "dates-and-times"],
      goal: "Group by month, and choose a period without losing its last day.",
      instructions: [
        "For January, February and March 2026, give the month (like 2026-01), the number of paid orders and the revenue of their products.",
        "One row per month, in the order of time. The column placed holds a day and a time, such as 2026-03-31 18:40.",
        "The whole of 31 March belongs to the quarter. 1 April does not, even at 00:00.",
      ],
      starter: one("SELECT orders.placed, orders.id, lines.quantity * lines.price\nFROM orders\nJOIN lines ON lines.order_id = orders.id\nWHERE orders.status = 'paid'\n  AND orders.placed BETWEEN '2026-01-01' AND '2026-03-31'"),
      solution: one(Q.months),
      tests: tests(`
def _expected(s):
    months = {}
    for o in _paid(s):
        if o.placed[:7] in ("2026-01", "2026-02", "2026-03"):
            months.setdefault(o.placed[:7], []).append(o)
    return [(m, len(orders), _money(_lines_of(s, orders))) for m, orders in sorted(months.items())]`, `
def test_example():
    """In the shop of the exercise: one row per month of the quarter."""
    s = _example()
    _check(QUERY, s, _expected(s), ${cols("month", "number of orders", "revenue")})

def test_edges():
    """1 January at 00:00 and 31 March at 23:59 are in; 31 December and 1 April at 00:00 are out."""
    days = ["2025-12-31 23:59", "2026-01-01 00:00", "2026-03-31 23:59", "2026-04-01 00:00"]
    s = _open(customers=[(1, "Ada Lund", "Lyon")], products=[(1, "Oak lamp", "Lamps", 24, 5), (2, "Oak box", "Storage", 12, 5)],
              orders=[(i, 1, day, "paid", 0) for i, day in enumerate(days, 1)], lines=[(i, 1, 1, 24) for i in (1, 2, 3, 4)] + [(3, 2, 1, 12)])
    _check(QUERY, s, [("2026-01", 1, 24), ("2026-03", 1, 36)], ${cols("month", "number of orders", "revenue")})

def test_new_data():
    """Other shops, different at every test run."""
${NEW("QUERY", "_expected", cols("month", "number of orders", "revenue"))}`),
      wrong: [but(Q.months, ["< '2026-04-01'", "<= '2026-03-31'"]), but(Q.months, ["< '2026-04-01'", "<= '2026-04-01 00:00'"]), but(Q.months, ["COUNT(DISTINCT orders.id)", "COUNT(*)"]), but(Q.months, ["%Y-%m", "%m"]), but(Q.months, [">= '2026-01-01'", "> '2026-01-01 00:00'"]), but(Q.months, ["orders.status = 'paid'\n  AND ", ""])].map(one),
      hints: [
        "The text 2026-03-31 18:40 comes after 2026-03-31, so BETWEEN … AND '2026-03-31' loses that evening.",
        "Say it with the first moment that is out: placed >= '2026-01-01' AND placed < '2026-04-01'.",
        "strftime('%Y-%m', orders.placed) gives the month: group by it. An order has several lines, so count COUNT(DISTINCT orders.id).",
      ],
      docs: [["Dates in SQLite", "Dates are texts, year first, so they sort in the order of time. strftime('%Y-%m', placed) gives the month."], ["A period", "Start included, end excluded: placed >= first day AND placed < day after the last one. It works for days, hours, and every length of month."], ["Other databases", "The idea is the same, the function is not: date_trunc('month', placed) in PostgreSQL, for example."]],
      takeaway: "From the first day included to the next one excluded: no evening is lost.",
      skill: "python.sql-analysis.write",
      objectives: { test_edges: "python.dates-and-times.write" },
    }),
    ex({
      id: "py8.one-spelling",
      kind: "program",
      title: "One channel, three spellings",
      concepts: ["sql-queries", "data-validation"],
      files: { "ads.sql": ADS },
      goal: "Group words that were typed by hand, without losing half of them.",
      instructions: [
        "Three people note the orders of each day, and each one writes the channel in their own way: email, “ Email”, “EMAIL ”.",
        "Give one row per channel: its name in small letters without spaces around it, and its orders in total.",
        "The channel with the most orders first; for the same total, in alphabetical order.",
      ],
      starter: adsOne("SELECT source, SUM(orders) AS total\nFROM orders_by_source\nGROUP BY source\nORDER BY total DESC, source"),
      solution: adsOne(Q.spelled),
      tests: adsTests(`
def _expected(s):
    totals = {}
    for _, source, orders in s.sources:
        name = source.strip().lower()
        totals[name] = totals.get(name, 0) + orders
    return sorted(totals.items(), key=lambda row: (-row[1], row[0]))`, `
def test_example():
    """In the export of the exercise: one row per channel."""
    s = _export()
    _check(QUERY, s, _expected(s), ${cols("channel", "orders")})

def test_capitals_and_spaces():
    """Capitals, and a space before or after, do not make another channel."""
    s = _ads(sources=[("2026-05-04", "email", 1), ("2026-05-05", "EMAIL", 2), ("2026-05-06", " email", 4), ("2026-05-07", "email ", 8), ("2026-05-08", "Search", 3)])
    _check(QUERY, s, [("email", 15), ("search", 3)], ${cols("channel", "orders")})

def test_new_data():
    """Other exports, different at every test run."""
    for i in range(4):
        s = _other(SEED + i)
        _check(QUERY, s, _expected(s), ${cols("channel", "orders")})`),
      wrong: [but(Q.spelled, ["LOWER(TRIM(source))", "LOWER(source)"]), but(Q.spelled, ["LOWER(TRIM(source))", "TRIM(source)"]), but(Q.spelled, ["GROUP BY channel", "GROUP BY source"]), but(Q.spelled, ["LOWER(TRIM(source))", "UPPER(TRIM(source))"]), but(Q.spelled, ["SUM(orders)", "COUNT(*)"])].map(adsOne),
      hints: [
        "Run the start code: how many rows speak about email? For the database, a capital letter or a space makes another word.",
        "LOWER(source) writes in small letters, TRIM(source) takes away the spaces around. One can go inside the other: LOWER(TRIM(source)).",
        "Give the clean text a name, AS channel, and group by it: GROUP BY channel. Grouping by source keeps the old spellings apart.",
      ],
      docs: [["GROUP BY a clean value", "SQLite, PostgreSQL and MySQL accept the name given with AS in GROUP BY. In SQL Server, write the calculation again: GROUP BY LOWER(TRIM(source))."], ["Accents", "In SQLite, LOWER only changes the letters A to Z: É stays É. Other databases change it."]],
      takeaway: "Clean the word, then group by the clean word. The rows themselves stay as they came.",
      skill: "python.sql-queries.write",
      objectives: { test_capitals_and_spaces: "python.data-validation.write" },
    }),
    ex({
      id: "py8.campaign-country",
      kind: "program",
      title: "The country inside the campaign name",
      concepts: ["sql-analysis", "data-validation"],
      files: { "ads.sql": ADS },
      goal: "Cut a text at a sign, whatever its length — and show the names that break the rule.",
      instructions: [
        "A campaign name starts with its country, then the sign _: FR_search_lamps, DACH_email_lamps.",
        "Give one row per country: the country, the spend, and the cost per click (spend divided by clicks) with 2 decimals. The highest spend first; for the same spend, in alphabetical order.",
        "Some names were written without the sign _. Put their spend on a row named unknown: the total must stay right.",
      ],
      starter: adsOne("SELECT SUBSTR(name, 1, 2) AS country, SUM(spend) AS spend\nFROM campaigns\nGROUP BY country\nORDER BY spend DESC, country"),
      solution: adsOne(Q.countries),
      tests: adsTests(`
def _expected(s):
    groups = {}
    for name, clicks, spend in s.campaigns:
        country = name.split("_")[0] if "_" in name else "unknown"
        old = groups.get(country, (0, 0))
        groups[country] = (old[0] + spend, old[1] + clicks)
    return sorted(((c, spend, _round(spend / clicks, 2)) for c, (spend, clicks) in groups.items()), key=lambda row: (-row[1], row[0]))`, `
def test_example():
    """In the export of the exercise: one row per country, and the unknown ones."""
    s = _export()
    _check(QUERY, s, _expected(s), ${cols("country", "spend", "cost per click")})

def test_length_of_the_country():
    """A country can have 2 letters or 7."""
    s = _ads(campaigns=[("FR_search_lamps", 100, 50), ("BENELUX_search_lamps", 100, 90), ("BENELUX_email_desks", 100, 30)])
    _check(QUERY, s, [("BENELUX", 120, 0.6), ("FR", 50, 0.5)], ${cols("country", "spend", "cost per click")})

def test_names_without_the_sign():
    """Names without the sign _ are together on the row unknown."""
    s = _ads(campaigns=[("FR_search_lamps", 100, 50), ("summer test", 100, 70), ("brand", 300, 130)])
    _check(QUERY, s, [("unknown", 200, 0.5), ("FR", 50, 0.5)], ${cols("country", "spend", "cost per click")})

def test_new_data():
    """Other exports, different at every test run."""
    for i in range(4):
        s = _other(SEED + i)
        _check(QUERY, s, _expected(s), ${cols("country", "spend", "cost per click")})`),
      wrong: [but(Q.countries, ["INSTR(name, '_') - 1", "2"]), but(Q.countries, ["INSTR(name, '_') - 1", "INSTR(name, '_')"]), but(Q.countries, ["1.0 * SUM(spend)", "SUM(spend)"]), but(Q.countries, ["ROUND(1.0 * SUM(spend) / SUM(clicks), 2)", "ROUND(AVG(1.0 * spend / clicks), 2)"]), but(Q.countries, ["FROM campaigns\n", "FROM campaigns\nWHERE INSTR(name, '_') > 0\n"]), but(Q.countries, ["'unknown'", "name"])].map(adsOne),
      hints: [
        "SUBSTR(name, 1, 2) keeps two letters: DACH becomes DA. INSTR(name, '_') gives the place of the sign: 3 in FR_search_lamps, 5 in DACH_email_lamps.",
        "Keep one letter less than this place: SUBSTR(name, 1, INSTR(name, '_') - 1). When the sign is not there, INSTR gives 0.",
        "So: CASE WHEN INSTR(name, '_') > 0 THEN SUBSTR(…) ELSE 'unknown' END AS country. For the cost per click, 1.0 * SUM(spend) / SUM(clicks) keeps the decimals.",
      ],
      docs: [["SUBSTR(text, start, length)", "Keeps a piece of the text. The first character is 1, and not 0 as in Python. Without a length, it goes to the end."], ["INSTR(text, piece)", "The place of the piece, or 0 when it is not there. PostgreSQL writes STRPOS, and also has SPLIT_PART(name, '_', 1), which does it all."], ["A rate per group", "Add up the spend, add up the clicks, then divide. The average of the rates gives a small campaign as much weight as a large one."]],
      takeaway: "Cut at the sign, not at a number of letters. And give a row to what does not follow the rule.",
      skill: "python.sql-analysis.write",
      objectives: { test_names_without_the_sign: "python.data-validation.write" },
    }),
    ex({
      id: "py8.came-back",
      kind: "program",
      title: "How many customers came back?",
      concepts: ["sql-analysis", "sql-queries"],
      goal: "Answer in two steps: first one row per customer, then one row for the shop.",
      instructions: [
        "Give one row with three values: the number of customers with at least one paid order, the number of those with at least two, and the share of the second in the first.",
        "The share is a percentage with 1 decimal, for example 66.7.",
      ],
      starter: one("SELECT customer_id, COUNT(*) AS orders\nFROM orders\nWHERE status = 'paid'\nGROUP BY customer_id"),
      solution: one(Q.back),
      tests: tests(`
def _expected(s):
    counts = {}
    for o in _paid(s):
        counts[o.customer_id] = counts.get(o.customer_id, 0) + 1
    back = sum(n >= 2 for n in counts.values())
    return [(len(counts), back, _round(100 * back / len(counts), 1))]`, `
def test_example():
    """In the shop of the exercise: customers, those who came back, and the share."""
    s = _example()
    _check(QUERY, s, _expected(s), ${cols("customers", "came back", "share in %")})

def test_share_has_decimals():
    """Two customers out of three make 66.7, and not 66 or 0."""
    s = _open(customers=[(1, "Ada", None), (2, "Emil", None), (3, "Mina", None), (4, "Noor", None)], products=[], lines=[],
              orders=[(i, c, "2026-01-05 10:00", "paid", 0) for i, c in enumerate([1, 1, 2, 2, 2, 3], 1)] + [(7, 3, "2026-01-06 10:00", "cancelled", 0), (8, 4, "2026-01-06 10:00", "cancelled", 0)])
    _check(QUERY, s, [(3, 2, 66.7)], ${cols("customers", "came back", "share in %")})

def test_new_data():
    """Other shops, different at every test run."""
${NEW("QUERY", "_expected", cols("customers", "came back", "share in %"))}`),
      wrong: [but(Q.back, ["100.0 *", "100 *"]), but(Q.back, ["  WHERE status = 'paid'\n", ""]), but(Q.back, ["ROUND(100.0 * SUM(orders >= 2) / COUNT(*), 1)", "ROUND(1.0 * SUM(orders >= 2) / COUNT(*), 1)"]), but(Q.back, ["/ COUNT(*), 1)", "/ (SELECT COUNT(*) FROM customers), 1)"]), but(Q.back, ["SUM(orders >= 2) AS", "SUM(orders > 2) AS"])].map(one),
      hints: [
        "The start code is the first step: one row per customer. Put it in WITH buyers AS ( … ), then write SELECT … FROM buyers.",
        "COUNT(*) counts the buyers. SUM(CASE WHEN orders >= 2 THEN 1 ELSE 0 END) counts those who came back.",
        "Two whole numbers divided give a whole number in SQLite: 2 / 3 is 0. Start with 100.0, then ROUND(…, 1).",
      ],
      docs: [["WITH … AS", "One step per name. Read it like a recipe: buyers first, then the question about buyers."], ["CASE WHEN … THEN … ELSE … END", "Gives a value that depends on a condition. Adding up ones and zeros counts the rows that match."], ["Whole numbers", "In SQLite and PostgreSQL, 2 / 3 gives 0. Write 2.0 / 3, or start with 100.0 for a percentage."]],
      takeaway: "One question about customers needs one row per customer first.",
      skill: "python.sql-analysis.write",
      objectives: { test_share_has_decimals: "python.sql-queries.write" },
    }),
    ex({
      id: "py8.best-of-each",
      kind: "program",
      title: "The best seller of each category",
      concepts: ["sql-analysis", "sql-joins"],
      goal: "Compare rows inside their group, without losing the rows.",
      instructions: [
        "For each category, give the product that sold the most in paid orders: category, name and quantity sold.",
        "If two products share the first place, give both. A category without a sale does not appear.",
        "In the alphabetical order of the categories, then of the names.",
      ],
      starter: one("SELECT products.category, products.name, SUM(lines.quantity) AS sold\nFROM lines\nJOIN products ON products.id = lines.product_id\nJOIN orders ON orders.id = lines.order_id\nWHERE orders.status = 'paid'\nGROUP BY products.id\nORDER BY sold DESC"),
      solution: one(Q.best),
      tests: tests(`
def _expected(s):
    sold = {}
    for l in _lines_of(s, _paid(s)):
        sold[l.product_id] = sold.get(l.product_id, 0) + l.quantity
    best = {}
    for p in s.products:
        if p.id in sold:
            best[p.category] = max(best.get(p.category, 0), sold[p.id])
    return sorted((p.category, p.name, sold[p.id]) for p in s.products if p.id in sold and sold[p.id] == best[p.category])`, `
def test_example():
    """In the shop of the exercise: the best seller of each category."""
    s = _example()
    _check(QUERY, s, _expected(s), ${cols("category", "name", "quantity sold")})

def test_shared_first_place():
    """Two products that sold the same quantity are both given."""
    s = _open(customers=[(1, "Ada Lund", "Lyon")], orders=[(1, 1, "2026-01-05 10:00", "paid", 0), (2, 1, "2026-01-06 10:00", "cancelled", 0)],
              products=[(1, "Oak lamp", "Lamps", 24, 5), (2, "Desk lamp", "Lamps", 50, 5), (3, "Paper lantern", "Lamps", 12, 5), (4, "Oak box", "Storage", 12, 5)],
              lines=[(1, 1, 3, 24), (1, 2, 3, 50), (1, 3, 1, 12), (2, 4, 9, 12)])
    _check(QUERY, s, [("Lamps", "Desk lamp", 3), ("Lamps", "Oak lamp", 3)], ${cols("category", "name", "quantity sold")})

def test_new_data():
    """Other shops, different at every test run."""
${NEW("QUERY", "_expected", cols("category", "name", "quantity sold"))}`),
      wrong: [but(Q.best, ["RANK()", "ROW_NUMBER()"]), but(Q.best, ["PARTITION BY category ", ""]), but(Q.best, ["sold DESC)", "sold)"]), but(Q.best, ["  WHERE orders.status = 'paid'\n", ""]), "SELECT category, name, MAX(sold) AS sold FROM (SELECT products.category, products.name, SUM(lines.quantity) AS sold FROM lines JOIN products ON products.id = lines.product_id JOIN orders ON orders.id = lines.order_id WHERE orders.status = 'paid' GROUP BY products.id) GROUP BY category ORDER BY category, name"].map(one),
      hints: [
        "The start code gives the quantity of every product. Name this step: WITH sales AS ( … ). ORDER BY can wait for the end.",
        "Second step, a place in each category: RANK() OVER (PARTITION BY category ORDER BY sold DESC) AS place.",
        "WHERE cannot use place in the same query. Give the second step a name too, then write SELECT … FROM ranked WHERE place = 1.",
      ],
      docs: [["function() OVER ( … )", "Computes over a window of rows and keeps every row. PARTITION BY says who is compared with whom, ORDER BY in which order."], ["ROW_NUMBER, RANK, DENSE_RANK", "For 9, 9, 5: ROW_NUMBER gives 1, 2, 3 and picks a winner for you; RANK gives 1, 1, 3; DENSE_RANK gives 1, 1, 2."]],
      takeaway: "GROUP BY folds the rows of a group. OVER compares them and keeps them.",
      skill: "python.sql-analysis.write",
    }),
    ex({
      id: "py8.month-change",
      kind: "program",
      title: "Better than last month?",
      concepts: ["sql-analysis", "time-series-in-pandas"],
      goal: "Put each month next to the one before, and keep a running total.",
      instructions: [
        "For each month with a paid order, give the month (like 2026-01), the revenue of the products, the change from the month on the row above, and the total since the first month.",
        "The first month has nothing before it: its change is NULL (None in Python), not 0.",
        "In the order of time.",
      ],
      starter: one("SELECT strftime('%Y-%m', orders.placed) AS month, SUM(lines.quantity * lines.price) AS revenue\nFROM orders\nJOIN lines ON lines.order_id = orders.id\nWHERE orders.status = 'paid'\nGROUP BY month"),
      solution: one(Q.change),
      tests: tests(`
def _expected(s):
    months = {}
    for o in _paid(s):
        months[o.placed[:7]] = months.get(o.placed[:7], 0) + _money(_lines_of(s, [o]))
    rows, before, total = [], None, 0
    for month in sorted(months):
        total += months[month]
        rows.append((month, months[month], None if before is None else months[month] - before, total))
        before = months[month]
    return rows`, `
def test_example():
    """In the shop of the exercise: revenue, change and running total of each month."""
    s = _example()
    _check(QUERY, s, _expected(s), ${cols("month", "revenue", "change", "total so far")})

def test_first_month_and_fall():
    """The first change is None, and a month that sells less has a negative change."""
    s = _open(customers=[(1, "Ada Lund", "Lyon")], products=[(1, "Oak lamp", "Lamps", 24, 5)], orders=[(1, 1, "2026-02-05 10:00", "paid", 5), (2, 1, "2025-12-05 10:00", "paid", 5), (3, 1, "2026-01-05 10:00", "paid", 5)], lines=[(1, 1, 1, 20), (2, 1, 2, 20), (3, 1, 4, 20)])
    _check(QUERY, s, [("2025-12", 40, None, 40), ("2026-01", 80, 40, 120), ("2026-02", 20, -60, 140)], ${cols("month", "revenue", "change", "total so far")})

def test_new_data():
    """Other shops, different at every test run."""
${NEW("QUERY", "_expected", cols("month", "revenue", "change", "total so far"))}`),
      wrong: [but(Q.change, ["LAG(revenue)", "LEAD(revenue)"]), but(Q.change, ["LAG(revenue)", "LAG(revenue, 1, 0)"]), but(Q.change, ["SUM(revenue) OVER (ORDER BY month)", "SUM(revenue) OVER ()"]), but(Q.change, ["revenue - LAG(revenue) OVER (ORDER BY month)", "LAG(revenue) OVER (ORDER BY month) - revenue"]), but(Q.change, ["'%Y-%m'", "'%m'"])].map(one),
      hints: [
        "Name the start query with WITH months AS ( … ), then write SELECT month, revenue, … FROM months ORDER BY month.",
        "LAG(revenue) OVER (ORDER BY month) gives the revenue of the row above.",
        "The change is revenue - LAG(revenue) OVER (ORDER BY month). The running total is SUM(revenue) OVER (ORDER BY month).",
      ],
      docs: [["LAG and LEAD", "The value of the row before, and of the row after, in the order given in OVER. NULL when there is none."], ["SUM(…) OVER (ORDER BY …)", "Adds up from the first row to this one. With OVER (), it gives the total of all rows on each one."], ["A month without a sale", "It has no row at all, so the change then compares with an older month. Say it in your report, or start from a list of months."]],
      takeaway: "LAG looks one row up. Check that this row really is last month.",
      skill: "python.sql-analysis.write",
    }),
    ex({
      id: "py8.cohorts",
      kind: "program",
      title: "Do the customers of January come back?",
      concepts: ["sql-analysis", "sql-joins"],
      goal: "Follow the customers by the month of their first order, and leave empty what nobody can know yet.",
      instructions: [
        "Put each customer in the month of their first paid order. For each month: the month (like 2026-01), the number of customers, and how many of them placed another paid order at most 60 days after the first one. In the order of time.",
        "Compare the days, without the hours: julianday(date(…)) turns a day into a number. A customer who came back three times counts once.",
        "The data stop on 30 June 2026. The customers of May and June have not had 60 days yet: for months after 2026-04, the last value is NULL, and not 0.",
      ],
      starter: one("SELECT customer_id, MIN(placed) AS placed, strftime('%Y-%m', MIN(placed)) AS month\nFROM orders\nWHERE status = 'paid'\nGROUP BY customer_id"),
      solution: one(Q.cohorts),
      tests: tests(`
from datetime import date as _date

def _expected(s):
    mine = {}
    for o in _paid(s):
        mine.setdefault(o.customer_id, []).append(o.placed)
    months = {}
    for dates in mine.values():
        first = min(dates)
        day = _date.fromisoformat(first[:10])
        back = any(d > first and (_date.fromisoformat(d[:10]) - day).days <= 60 for d in dates)
        n, again = months.get(first[:7], (0, 0))
        months[first[:7]] = (n + 1, again + back)
    return [(m, n, again if m <= "2026-04" else None) for m, (n, again) in sorted(months.items())]

def _orders(*rows):
    people = sorted({r[0] for r in rows})
    return _open(customers=[(i, f"Customer {i}", None) for i in people], products=[], lines=[], orders=[(i, c, placed, status, 0) for i, (c, placed, status) in enumerate(rows, 1)])`, `
def test_example():
    """In the shop of the exercise: one row per month of a first order."""
    s = _example()
    _check(QUERY, s, _expected(s), ${cols("month", "customers", "came back")})

def test_sixty_days():
    """The 60th day counts, even in the evening. The 61st does not."""
    s = _orders((1, "2026-01-10 09:00", "paid"), (1, "2026-03-11 21:00", "paid"), (2, "2026-01-10 18:00", "paid"), (2, "2026-03-12 08:00", "paid"))
    _check(QUERY, s, [("2026-01", 2, 1)], ${cols("month", "customers", "came back")})

def test_once_each():
    """Three returns make one customer. A cancelled order brings nobody back, and starts nothing."""
    s = _orders((1, "2026-02-01 10:00", "paid"), (1, "2026-02-03 10:00", "paid"), (1, "2026-02-20 10:00", "paid"), (1, "2026-03-20 10:00", "paid"), (2, "2026-02-05 10:00", "paid"), (2, "2026-02-09 10:00", "cancelled"), (3, "2026-01-02 10:00", "cancelled"), (3, "2026-03-04 10:00", "paid"))
    _check(QUERY, s, [("2026-02", 2, 1), ("2026-03", 1, 0)], ${cols("month", "customers", "came back")})

def test_too_early_to_know():
    """April has had its 60 days: 0 is an answer. May has not: NULL (None in Python), even if someone came back."""
    s = _orders((1, "2026-04-30 10:00", "paid"), (2, "2026-05-01 10:00", "paid"), (2, "2026-05-04 10:00", "paid"))
    _check(QUERY, s, [("2026-04", 1, 0), ("2026-05", 1, None)], ${cols("month", "customers", "came back")})

def test_new_data():
    """Other shops, different at every test run."""
${NEW("QUERY", "_expected", cols("month", "customers", "came back"))}`),
      wrong: [
        but(Q.cohorts, ["COUNT(DISTINCT later.customer_id)", "COUNT(later.id)"]),
        but(Q.cohorts, ["COUNT(DISTINCT firsts.customer_id)", "COUNT(*)"]),
        but(Q.cohorts, ["LEFT JOIN", "JOIN"]),
        but(Q.cohorts, ["CASE WHEN firsts.month <= '2026-04' THEN COUNT(DISTINCT later.customer_id) END", "COUNT(DISTINCT later.customer_id)"]),
        but(Q.cohorts, ["THEN COUNT(DISTINCT later.customer_id) END", "THEN COUNT(DISTINCT later.customer_id) ELSE 0 END"]),
        but(Q.cohorts, ["<= 60", "< 60"]),
        but(Q.cohorts, ["julianday(date(later.placed)) - julianday(date(firsts.placed))", "julianday(later.placed) - julianday(firsts.placed)"]),
        but(Q.cohorts, ["  AND later.placed > firsts.placed\n", ""]),
        but(Q.cohorts, ["  AND later.status = 'paid'\n", ""]),
        but(Q.cohorts, ["  WHERE status = 'paid'\n", ""]),
        but(Q.cohorts, ["strftime('%Y-%m', MIN(placed))", "strftime('%m', MIN(placed))"]),
      ].map(one),
      hints: [
        "The start code finds the first order of each customer. Put it in WITH firsts AS ( … ): one row per customer.",
        "LEFT JOIN orders AS later ON later.customer_id = firsts.customer_id AND …: the same table comes back under another name. Put all the conditions about the later order in ON, so that a customer who never came back stays in the result.",
        "Count people, and not orders: COUNT(DISTINCT later.customer_id). For the months that are too recent: CASE WHEN firsts.month <= '2026-04' THEN COUNT(…) END. Without ELSE, the value is NULL.",
      ],
      docs: [["A cohort", "A group of customers who started at the same time. Following it says if the shop keeps people better than before. The total number of customers cannot say it."], ["The same table, twice", "FROM firsts LEFT JOIN orders AS later: a table can play two parts in a query, with two names."], ["Too early to know", "A recent group always looks worse, because it has had less time. Leave the value empty until everyone has had the same number of days."]],
      takeaway: "Give every group the same time. An empty value is more honest than a small one.",
      skill: "python.sql-analysis.write",
      objectives: { test_once_each: "python.sql-joins.write" },
    }),
    ex({
      id: "py8.last-visit",
      kind: "program",
      title: "Which link came just before the sale?",
      concepts: ["sql-analysis", "sql-joins"],
      files: { "visits.sql": VISITS },
      goal: "Find one row among several for each sale: the last visit before it.",
      instructions: [
        "Each sale goes to the source of the last visit that this visitor made before it. A visit after the sale does not count. A visit in the same minute does.",
        "Give one row per channel: its name, the number of sales and their amount. The highest amount first; for the same amount, in alphabetical order.",
        "A sale without any visit before it goes to a channel named unknown. The total must stay the total of the sales.",
      ],
      starter: visitOne("SELECT visits.source AS channel, COUNT(*) AS sales, SUM(sales.amount) AS revenue\nFROM sales\nJOIN visits ON visits.visitor = sales.visitor\nGROUP BY channel\nORDER BY revenue DESC, channel"),
      solution: visitOne(Q.lastVisit),
      tests: visitTests(`
def _expected(s):
    totals = {}
    for _, visitor, at, amount in s.sales:
        before = [(v[1], v[2]) for v in s.visits if v[0] == visitor and v[1] <= at]
        channel = max(before)[1] if before else "unknown"
        n, money = totals.get(channel, (0, 0))
        totals[channel] = (n + 1, money + amount)
    return sorted(((c, n, m) for c, (n, m) in totals.items()), key=lambda row: (-row[2], row[0]))`, `
def test_example():
    """In the export of the exercise: one row per channel."""
    s = _export()
    _check(QUERY, s, _expected(s), ${cols("channel", "sales", "revenue")})

def test_one_visit_per_sale():
    """Three visits before one sale: only the last one counts, and the amount is counted once."""
    s = _log([("v1", "2026-05-03 10:00", "email"), ("v1", "2026-05-01 10:00", "social"), ("v1", "2026-05-02 10:00", "search")], [(1, "v1", "2026-05-04 10:00", 50)])
    _check(QUERY, s, [("email", 1, 50)], ${cols("channel", "sales", "revenue")})

def test_after_the_sale():
    """A visit after the sale brought nothing. One in the same minute counts. A second sale looks again."""
    s = _log([("v1", "2026-05-01 10:00", "social"), ("v1", "2026-05-05 10:00", "email"), ("v2", "2026-05-01 10:00", "search")], [(1, "v1", "2026-05-02 10:00", 50), (2, "v1", "2026-05-06 10:00", 20), (3, "v2", "2026-05-01 10:00", 30)])
    _check(QUERY, s, [("social", 1, 50), ("search", 1, 30), ("email", 1, 20)], ${cols("channel", "sales", "revenue")})

def test_nothing_is_lost():
    """Nobody saw a visit, or only a later one: these sales are unknown, and still counted."""
    s = _log([("v1", "2026-05-05 10:00", "email")], [(1, "v1", "2026-05-02 10:00", 50), (2, "v9", "2026-05-06 10:00", 20)])
    _check(QUERY, s, [("unknown", 2, 70)], ${cols("channel", "sales", "revenue")})

def test_new_data():
    """Other months, different at every test run."""
    for i in range(4):
        s = _other(SEED + i)
        _check(QUERY, s, _expected(s), ${cols("channel", "sales", "revenue")})`),
      wrong: [
        but(Q.lastVisit, ["  LEFT JOIN visits", "  JOIN visits"]),
        but(Q.lastVisit, [" AND visits.at <= sales.at", ""]),
        but(Q.lastVisit, ["visits.at <= sales.at", "visits.at < sales.at"]),
        but(Q.lastVisit, ["ORDER BY visits.at DESC", "ORDER BY visits.at"]),
        but(Q.lastVisit, ["PARTITION BY sales.id", "PARTITION BY sales.visitor"]),
        but(Q.lastVisit, ["WHERE place = 1\n", ""]),
        but(Q.lastVisit, ["COALESCE(source, 'unknown')", "source"]),
        but(Q.lastVisit, ["ORDER BY revenue DESC, channel", "ORDER BY sales DESC, channel"]),
      ].map(visitOne),
      hints: [
        "Add up the revenue of the start code by hand: it is more than the sales. A sale appears once for each visit of its visitor.",
        "Number the visits of each sale, the latest first: ROW_NUMBER() OVER (PARTITION BY sales.id ORDER BY visits.at DESC) AS place. Do it in WITH ranked AS ( … ), then keep place = 1.",
        "LEFT JOIN visits ON visits.visitor = sales.visitor AND visits.at <= sales.at keeps the sales without a visit. COALESCE(source, 'unknown') gives them a name.",
      ],
      docs: [["The latest of each", "ROW_NUMBER() OVER (PARTITION BY … ORDER BY … DESC), then keep number 1. The same recipe finds the last price of a product or the last message of a customer."], ["A rule, not the truth", "“Last visit” gives everything to the end of the road. The visit that made someone discover the shop gets nothing. The Finance mission “Who made the sale?” compares several rules."]],
      takeaway: "Before you add up amounts after a JOIN, check that each sale is still there once.",
      skill: "python.sql-analysis.write",
      objectives: { test_after_the_sale: "python.sql-joins.write", test_nothing_is_lost: "python.sql-joins.write" },
    }),
    ex({
      id: "py8.returns",
      kind: "program",
      title: "The campaign that looked the best",
      concepts: ["sql-analysis", "sql-joins"],
      files: { "returns.sql": BACK },
      goal: "Compare the return rate of campaigns that did not start on the same day.",
      instructions: [
        "Customers have 30 days to send a parcel back. The data stop on 30 June 2026. An order sent on 27 June has no return yet, and this says nothing about it.",
        "Keep only the orders that have had their 30 days: those sent on 31 May or before. For each campaign, give its name, the number of these orders, and the share of them, in percent with one decimal, that came back at most 30 days after the day when they were sent.",
        "An order with two parcels back is still one order. A campaign where everything was kept has 0, and it stays in the list. A campaign without any order that is old enough does not appear.",
        "The highest share first. For the same share, in alphabetical order.",
      ],
      starter: backOne("SELECT campaign, COUNT(*) AS sent, ROUND(100.0 * COUNT(returns.order_id) / COUNT(*), 1) AS came_back\nFROM orders\nLEFT JOIN returns ON returns.order_id = orders.id\nGROUP BY campaign\nORDER BY came_back DESC, campaign"),
      solution: backOne(Q.returned),
      tests: backTests(`
def _expected(s):
    rows = {}
    for id, campaign, sent in s.orders:
        if sent > "2026-05-31":
            continue
        end = (_date.fromisoformat(sent) + _days(days=30)).isoformat()
        n, back = rows.get(campaign, (0, 0))
        rows[campaign] = (n + 1, back + any(o == id and day <= end for o, day in s.returns))
    return sorted(((c, n, _round(100 * b / n, 1)) for c, (n, b) in rows.items()), key=lambda row: (-row[2], row[0]))`, `
def test_example():
    """In the export of the exercise: three campaigns, and garden is too young."""
    s = _export()
    _check(QUERY, s, _expected(s), ${cols("campaign", "sent", "came back")})

def test_old_enough():
    """An order of 31 May counts, one of 1 June does not."""
    s = _sent([(1, "rugs", "2026-05-31"), (2, "rugs", "2026-06-01"), (3, "garden", "2026-06-01")], [(1, "2026-06-30")])
    _check(QUERY, s, [("rugs", 1, 100)], ${cols("campaign", "sent", "came back")})

def test_thirty_days():
    """A return on day 30 counts, one on day 31 does not."""
    s = _sent([(1, "rugs", "2026-04-01"), (2, "rugs", "2026-04-01")], [(1, "2026-05-01"), (2, "2026-05-02")])
    _check(QUERY, s, [("rugs", 2, 50)], ${cols("campaign", "sent", "came back")})

def test_two_parcels():
    """Two parcels of one order came back: one order sent, one order returned."""
    s = _sent([(1, "rugs", "2026-04-01"), (2, "rugs", "2026-04-01"), (3, "rugs", "2026-04-02")], [(1, "2026-04-10"), (1, "2026-04-12")])
    _check(QUERY, s, [("rugs", 3, 33.3)], ${cols("campaign", "sent", "came back")})

def test_everything_kept():
    """A campaign without any return stays in the list, with 0."""
    s = _sent([(1, "letter", "2026-04-01"), (2, "rugs", "2026-04-01"), (3, "letter", "2026-06-20")], [(2, "2026-04-10")])
    _check(QUERY, s, [("rugs", 1, 100), ("letter", 1, 0)], ${cols("campaign", "sent", "came back")})

def test_new_data():
    """Other campaigns, different at every test run."""
    for i in range(4):
        s = _other(SEED + i)
        _check(QUERY, s, _expected(s), ${cols("campaign", "sent", "came back")})`),
      wrong: [
        but(Q.returned, ["WHERE orders.sent <= '2026-05-31'\n", ""]),
        but(Q.returned, ["<= '2026-05-31'", "< '2026-05-31'"]),
        but(Q.returned, [" AND returns.back <= date(orders.sent, '+30 days')", ""]),
        but(Q.returned, ["returns.back <= date", "returns.back < date"]),
        but(Q.returned, ["LEFT JOIN", "JOIN"]),
        but(Q.returned, ["COUNT(DISTINCT orders.id) AS sent", "COUNT(*) AS sent"]),
        but(Q.returned, ["COUNT(DISTINCT returns.order_id)", "COUNT(returns.order_id)"]),
        but(Q.returned, ["orders.id AND returns.back <= date(orders.sent, '+30 days')\nWHERE", "orders.id\nWHERE returns.back <= date(orders.sent, '+30 days') AND"]),
        but(Q.returned, ["ORDER BY came_back DESC", "ORDER BY sent DESC"]),
      ].map(backOne),
      hints: [
        "Run the start code: garden has the lowest share. When were its orders sent? Add a WHERE on orders.sent.",
        "The limit of 30 days goes in the ON of the LEFT JOIN: AND returns.back <= date(orders.sent, '+30 days'). In WHERE, it would take away the orders that were kept.",
        "COUNT(DISTINCT orders.id) counts each order once, even with two parcels back. COUNT(DISTINCT returns.order_id) counts the orders that came back.",
      ],
      docs: [["The same time for everybody", "Each order gets the same 30 days, and those that have not had them wait. The same rule is right for a second purchase, a cancelled subscription or an answer to an e-mail."], ["ON or WHERE?", "In a LEFT JOIN, a condition in ON chooses which rows of the right table to attach. In WHERE, it takes whole lines away, with the orders that have no return."]],
      takeaway: "A young group always looks better. Give the same number of days to each one before you compare.",
      skill: "python.sql-analysis.write",
      objectives: { test_everything_kept: "python.sql-joins.write", test_two_parcels: "python.sql-joins.write" },
    }),
    ex({
      id: "py8.star",
      kind: "program",
      title: "The lamp that changed shelf",
      concepts: ["sql-analysis", "sql-joins"],
      files: { "warehouse.sql": STAR },
      goal: "Join a table of sales with descriptions that change with time.",
      instructions: [
        "Many companies copy their data into a warehouse, arranged as a star schema. In the middle, a large table of facts: the sales. Around it, small tables that describe them: the products, the customers, the days. They are called dimensions.",
        "On 1 April, the oak lamp moved from the family Desk to the family Bedroom. The old row was kept, with its last day. So a product can have several rows, one for each period.",
        "For each family, give its name and its revenue, with the family that the product had on the day of the sale. The report of March must not change because somebody moved a lamp in April.",
        "A sale without any description that day counts under 'unknown'. The highest revenue first, then in alphabetical order.",
      ],
      starter: starOne("SELECT products.family AS shelf, SUM(sales.amount) AS revenue\nFROM sales\nJOIN products ON products.code = sales.code\nGROUP BY shelf\nORDER BY revenue DESC, shelf"),
      solution: starOne(Q.star),
      tests: starTests(`
def _expected(s):
    totals = {}
    for id, day, code, amount in s.sales:
        families = [f for c, name, f, first, last in s.products if c == code and first <= day and (last is None or day <= last)]
        family = families[0] if families else "unknown"
        totals[family] = totals.get(family, 0) + amount
    return sorted(totals.items(), key=lambda row: (-row[1], row[0]))`, `
def test_example():
    """In the export of the exercise: four lines, and the total of the sales is 815."""
    s = _export()
    _check(QUERY, s, _expected(s), ${cols("family", "revenue")})

def test_once_each():
    """One sale, a product with three periods: the sale is counted once."""
    s = _house([(1, "2026-05-10", "L1", 60)], [("L1", "Oak lamp", "Desk", "2026-01-01", "2026-03-31"), ("L1", "Oak lamp", "Bedroom", "2026-04-01", "2026-06-30"), ("L1", "Oak lamp", "Garden", "2026-07-01", None)])
    _check(QUERY, s, [("Bedroom", 60)], ${cols("family", "revenue")})

def test_both_days():
    """The first and the last day of a period are part of it."""
    s = _house([(1, "2026-03-31", "L1", 60), (2, "2026-04-01", "L1", 65)], [("L1", "Oak lamp", "Desk", "2026-01-01", "2026-03-31"), ("L1", "Oak lamp", "Bedroom", "2026-04-01", None)])
    _check(QUERY, s, [("Bedroom", 65), ("Desk", 60)], ${cols("family", "revenue")})

def test_unknown():
    """A code without description, and a sale before the first period: both under 'unknown'."""
    s = _house([(1, "2026-05-09", "R9", 40), (2, "2025-12-30", "D1", 180), (3, "2026-05-09", "D1", 180)], [("D1", "Pine desk", "Desk", "2026-01-01", None)])
    _check(QUERY, s, [("unknown", 220), ("Desk", 180)], ${cols("family", "revenue")})

def test_new_data():
    """Other products and sales, different at every test run."""
    for i in range(4):
        s = _other(SEED + i)
        _check(QUERY, s, _expected(s), ${cols("family", "revenue")})`),
      wrong: [
        but(Q.star, ["\n  AND sales.day >= products.first_day\n  AND (products.last_day IS NULL OR sales.day <= products.last_day)", ""]),
        but(Q.star, ["\n  AND sales.day >= products.first_day\n  AND (products.last_day IS NULL OR sales.day <= products.last_day)", " AND products.last_day IS NULL"]),
        but(Q.star, ["(products.last_day IS NULL OR sales.day <= products.last_day)", "sales.day <= products.last_day"]),
        but(Q.star, ["sales.day >= products.first_day", "sales.day > products.first_day"]),
        but(Q.star, ["sales.day <= products.last_day", "sales.day < products.last_day"]),
        but(Q.star, ["LEFT JOIN", "JOIN"]),
        but(Q.star, ["COALESCE(products.family, 'unknown')", "products.family"]),
        but(Q.star, ["ORDER BY revenue DESC, shelf", "ORDER BY shelf"]),
      ].map(starOne),
      hints: [
        "Run the start code and add the revenues. The sales are worth 815, and the report says much more: each sale of the lamp meets its two rows.",
        "Add the period in the ON: sales.day >= products.first_day AND (products.last_day IS NULL OR sales.day <= products.last_day).",
        "LEFT JOIN keeps the sales without description. COALESCE(products.family, 'unknown') gives them a name.",
      ],
      docs: [["Always check the total", "SELECT SUM(amount) FROM sales. If the report by family gives another total, a join has lost or repeated some sales."], ["Then or now?", "“With the shelf of that day” and “with today's shelf” are two good questions, with two answers. For the second one, keep only the rows where last_day IS NULL. Write in the title which one you chose."]],
      takeaway: "Descriptions change, and facts do not. Keep the old descriptions with their dates, or last year's report will change each morning.",
      skill: "python.sql-analysis.write",
      objectives: { test_once_each: "python.sql-joins.write", test_unknown: "python.sql-joins.write" },
    }),
    ex({
      id: "py8.audit",
      kind: "debug",
      title: "Audit: an assistant wrote “our three best customers”",
      concepts: ["sql-joins", "reviewing-generated-code"],
      goal: "Read a query that looks professional, runs, and is wrong three times.",
      instructions: [
        "The question: the three customers who spent the most on products in paid orders. Give their id, name and amount spent, at the price paid that day. Highest amount first; for the same amount, the smallest id first.",
        "An AI assistant wrote the query. It runs, and the names look right. It holds three mistakes.",
        "Find them and repair the query. Each check below looks at one mistake.",
      ],
      starter: one(Q.auditBad),
      solution: one(Q.audit),
      tests: tests(`
def _expected(s):
    spent = {}
    for o in _paid(s):
        spent[o.customer_id] = spent.get(o.customer_id, 0) + _money(_lines_of(s, [o]))
    names = {c.id: c.name for c in s.customers}
    return sorted(((c, names[c], amount) for c, amount in spent.items()), key=lambda row: (-row[2], row[0]))[:3]

def _case(orders, lines, name="Emil Berg", today=20):
    """Four customers, and products that cost 20 today."""
    return _open(customers=[(1, "Ada Lund", "Lyon"), (2, name, None), (3, "Mina Sato", None), (4, "Noor Haddad", None)], products=[(1, "Oak lamp", "Lamps", today, 5), (2, "Oak box", "Storage", 20, 5)], orders=orders, lines=lines)

def _orders(*status):
    return [(i, i, "2026-01-05 10:00", state, 0) for i, state in enumerate(status, 1)]`, `
def test_which_orders():
    """An order that was not paid does not count."""
    s = _case(_orders("paid", "cancelled", "paid", "paid"), [(1, 1, 3, 20), (2, 1, 9, 20), (3, 1, 2, 20), (4, 1, 1, 20)])
    _check(QUERY, s, [(1, "Ada Lund", 60), (3, "Mina Sato", 40), (4, "Noor Haddad", 20)], ${cols("id", "name", "amount spent")})

def test_which_price():
    """The amount is what the customer really paid."""
    s = _case(_orders("paid", "paid", "paid", "paid"), [(1, 1, 3, 15), (2, 1, 4, 10), (3, 2, 1, 20), (4, 2, 2, 20)])
    _check(QUERY, s, [(1, "Ada Lund", 45), (2, "Emil Berg", 40), (4, "Noor Haddad", 40)], ${cols("id", "name", "amount spent")})

def test_which_customer():
    """Two different customers stay two rows."""
    s = _case(_orders("paid", "paid", "paid", "paid"), [(1, 1, 2, 20), (2, 1, 3, 20), (3, 1, 4, 20), (4, 1, 1, 20)], name="Ada Lund")
    _check(QUERY, s, [(3, "Mina Sato", 80), (2, "Ada Lund", 60), (1, "Ada Lund", 40)], ${cols("id", "name", "amount spent")})

def test_new_data():
    """Everything together, on other shops (different at every test run)."""
${NEW("QUERY", "_expected", cols("id", "name", "amount spent"))}`),
      wrong: [but(Q.audit, ["WHERE orders.status = 'paid'\n", ""]), but(Q.audit, ["GROUP BY customers.id", "GROUP BY customers.name"]), but(Q.auditBad, ["GROUP BY customers.name", "WHERE orders.status = 'paid'\nGROUP BY customers.id"]), but(Q.audit, ["LIMIT 3", ""])].map(one),
      hints: [
        "Compare the question with the query, word by word: “paid orders”, “three customers”, “at the price paid that day”.",
        "Where does the query look at the status? And which of the two columns named price does it use?",
        "Two people can have the same name. What makes a customer unique is customers.id.",
      ],
      docs: [["How to audit a query", "1. Say what one row of the result is. 2. Follow each word of the question into the query. 3. Try one case that you can compute by hand."], ["A query that runs", "The database checks the grammar, never the meaning. An answer that looks right can be wrong."]],
      takeaway: "Check a query against the question, not against its looks.",
      skill: "python.sql-joins.debug",
      objectives: { test_new_data: "python.reviewing-generated-code.debug" },
    }),
    ex({
      id: "py8.trust",
      kind: "questions",
      files: undefined,
      title: "Which number would you send?",
      concepts: ["sql-joins", "sql-queries"],
      goal: "Four colleagues send you a query and its result. Decide what to answer.",
      instructions: ["The tables are those of the shop: customers, products, orders and lines. Answer from what you did in this module."],
      questions: [
        { id: "q_avg", prompt: "“Our average order is €23.” The query is SELECT AVG(quantity * price) FROM lines. What does €23 measure?", options: ["The average of a line. An order with three products counts as three.", "The average order: the colleague is right, and one line is one order", "The average order, once the cancelled orders have been left out", "The average amount that one customer spent, all orders together"], answer: 0, explain: "One row of lines is one product in one order. For the average order, first add up the lines of each order, then take the average.", skill: "python.sql-queries.interpret" },
        { id: "q_notin", prompt: "SELECT name FROM customers WHERE id NOT IN (SELECT customer_id FROM orders) gives no row, but you know customers without orders. One order has customer_id NULL. What happened?", options: ["The list given to NOT IN is too long to be compared", "The customers without orders were deleted from the table", "NOT IN needs an ORDER BY to compare", "With a NULL in the list, NOT IN can never say yes"], answer: 3, explain: "“Is 8 different from a value that is not known?” Nobody knows, so no row is kept. Use NOT EXISTS, or a LEFT JOIN with WHERE orders.id IS NULL.", skill: "python.sql-queries.interpret" },
        { id: "q_rows", prompt: "orders has 40 rows. You join customers on customers.id = orders.customer_id and get 38 rows. What is the best next step?", options: ["Nothing: a join always loses a few rows, and two are not many", "Look at the two orders whose customer is missing or not known", "Write DISTINCT after SELECT, to have clean rows", "Multiply the totals by 40 / 38"], answer: 1, explain: "Each order should find exactly one customer. Two did not: a LEFT JOIN with WHERE customers.id IS NULL shows which ones.", skill: "python.sql-queries.interpret" },
        { id: "q_distinct", prompt: "After a join, each customer appears several times. A colleague adds DISTINCT, and the list looks right. What is the risk?", options: ["DISTINCT also sorts the rows, so the best customers are no longer first", "There is none: the list looks right, so the join is right too", "The join still repeats rows, so a sum or a count added later will be wrong", "DISTINCT removes the customers without a city, as NULL is never different"], answer: 2, explain: "DISTINCT hides the repetition in this list only. Know why rows repeat, and make one row per customer before you compute.", skill: "python.sql-queries.interpret" },
        { id: "q_change", prompt: "A table shows “April: +120% on the row above”. The row above is February: March has no row. What do you write?", options: ["“Up 120% in one month, which is the best month of the year for the shop.”", "“Up 120% on February. Nothing was sold in March, or March is missing: I am checking.”", "“March brought 0 euros, so the growth from March to April cannot be calculated.”", "“Up 60% per month over two months, as 120 is two times 60.”"], answer: 1, explain: "LAG compares with the row above, not with last month. No row can mean no sale or no data: these are two different stories.", skill: "python.sql-queries.interpret" },
        { id: "q_where", prompt: "customers LEFT JOIN orders … WHERE orders.placed >= '2026-01-01'. Which customers are in the result?", options: ["All customers, with NULL for those without an order", "Only customers who never ordered", "Only customers with an order since 1 January", "All customers who ordered at least once, at any time"], answer: 2, explain: "WHERE runs after the join. For a customer without an order, NULL >= '2026-01-01' is not a yes, so the row goes.", skill: "python.sql-queries.interpret" },
      ],
      hints: ["For each query, ask first: what is one row here?", "NULL never says yes to a comparison.", "LAG looks at rows, not at the calendar."],
      docs: [["One row is…", "Finish this sentence for each step of a query: “one row is one order”, “one row is one product in one order”. Most wrong totals come from a step where the sentence changed."]],
      takeaway: "“What is one row?” finds most wrong numbers.",
    }),
    ex({
      id: "py8.monday",
      kind: "program",
      title: "The Monday meeting: three questions, no recipe",
      concepts: ["sql-analysis", "sql-joins", "sql-queries"],
      goal: "Nobody tells you which tool to use. Read the question, choose the steps, check the edges.",
      instructions: [
        "Only paid orders count, for the three questions.",
        "ASLEEP — “Who has not bought since the end of March?” The customers who bought before 1 April 2026 and never since: id, name and the day of their last order (like 2026-02-27). Oldest day first, then by id.",
        "SHORT — “What did we sell in June that we could not sell again?” The products whose quantity sold since 1 June 2026 is more than their stock: name, quantity sold and stock, by name. A product without a stock number is made to order: it is never short.",
        "SHARES — “Where does the money come from?” The revenue of each category and its share of the total, in % with 1 decimal. Highest revenue first, then by category.",
      ],
      starter: several({ ASLEEP: "SELECT id, name\nFROM customers", SHORT: "SELECT name, stock\nFROM products", SHARES: "SELECT category\nFROM products" }),
      solution: several({ ASLEEP: Q.asleep, SHORT: Q.short, SHARES: Q.shares }),
      tests: tests(`
def _asleep(s):
    last = {}
    for o in _paid(s):
        last[o.customer_id] = max(last.get(o.customer_id, ""), o.placed)
    rows = [(c.id, c.name, last[c.id][:10]) for c in s.customers if c.id in last and last[c.id] < "2026-04-01"]
    return sorted(rows, key=lambda row: (row[2], row[0]))

def _short(s):
    june = _lines_of(s, [o for o in _paid(s) if o.placed >= "2026-06-01"])
    rows = [(p.name, sum(l.quantity for l in june if l.product_id == p.id), p.stock) for p in s.products]
    return sorted(row for row in rows if row[2] is not None and row[1] > row[2])

def _shares(s):
    kind = {p.id: p.category for p in s.products}
    revenue = {}
    for l in _lines_of(s, _paid(s)):
        revenue[kind[l.product_id]] = revenue.get(kind[l.product_id], 0) + l.quantity * l.price
    total = sum(revenue.values())
    return sorted(((c, r, _round(100 * r / total, 1)) for c, r in revenue.items()), key=lambda row: (-row[1], row[0]))`, `
def test_asleep():
    """ASLEEP gives the customers whose last paid order is before 1 April."""
    s = _example()
    _check(ASLEEP, s, _asleep(s), ${cols("id", "name", "day of the last order")})

def test_asleep_edges():
    """31 March in the evening is before; 1 April at 00:00 is not; a cancelled order in May wakes nobody."""
    s = _open(customers=[(1, "Ada", None), (2, "Emil", None), (3, "Mina", None), (4, "Noor", None)], products=[], lines=[],
              orders=[(1, 1, "2026-03-31 23:50", "paid", 0), (2, 2, "2026-04-01 00:00", "paid", 0), (3, 3, "2026-01-05 10:00", "paid", 0), (4, 3, "2026-05-05 10:00", "cancelled", 0), (5, 4, "2026-02-01 10:00", "cancelled", 0)])
    _check(ASLEEP, s, [(3, "Mina", "2026-01-05"), (1, "Ada", "2026-03-31")], ${cols("id", "name", "day of the last order")})

def test_short():
    """SHORT gives the products that sold more since 1 June than what is left."""
    s = _example()
    _check(SHORT, s, _short(s), ${cols("name", "quantity sold", "stock")})

def test_short_edges():
    """As many sold as left is not short; a stock of 0 is; made to order never is; two orders add up; May does not count."""
    s = _open(customers=[(1, "Ada", None)], products=[(1, "Equal", "A", 10, 3), (2, "Empty", "A", 10, 0), (3, "To order", "A", 10, None), (4, "May", "A", 10, 1), (5, "Two orders", "A", 10, 3)],
              orders=[(1, 1, "2026-06-01 00:00", "paid", 0), (2, 1, "2026-05-31 23:00", "paid", 0), (3, 1, "2026-06-09 10:00", "cancelled", 0), (4, 1, "2026-06-20 10:00", "paid", 0)],
              lines=[(1, 1, 2, 10), (1, 2, 1, 10), (1, 3, 8, 10), (1, 5, 2, 10), (2, 4, 5, 10), (3, 1, 9, 10), (4, 1, 1, 10), (4, 5, 2, 10)])
    _check(SHORT, s, [("Empty", 1, 0), ("Two orders", 4, 3)], ${cols("name", "quantity sold", "stock")})

def test_shares():
    """SHARES gives each category that sold, its revenue and its share of the total."""
    s = _example()
    _check(SHARES, s, _shares(s), ${cols("category", "revenue", "share in %")})

def test_new_data():
    """The three queries, on other shops (different at every test run)."""
    for i in range(4):
        s = _shop(SEED + i)
        _check(ASLEEP, s, _asleep(s), ${cols("id", "name", "day of the last order")})
        _check(SHORT, s, _short(s), ${cols("name", "quantity sold", "stock")})
        _check(SHARES, s, _shares(s), ${cols("category", "revenue", "share in %")})`),
      wrong: [
        { ASLEEP: but(Q.asleep, ["HAVING MAX(orders.placed) < '2026-04-01'\n", ""], ["orders.status = 'paid'", "orders.status = 'paid' AND orders.placed < '2026-04-01'"]), SHORT: Q.short, SHARES: Q.shares },
        { ASLEEP: but(Q.asleep, ["WHERE orders.status = 'paid'\n", ""]), SHORT: Q.short, SHARES: Q.shares },
        { ASLEEP: but(Q.asleep, ["< '2026-04-01'", "<= '2026-03-31'"]), SHORT: Q.short, SHARES: Q.shares },
        { ASLEEP: Q.asleep, SHORT: but(Q.short, ["HAVING sold > products.stock", "HAVING sold > COALESCE(products.stock, 0)"]), SHARES: Q.shares },
        { ASLEEP: Q.asleep, SHORT: but(Q.short, ["sold > products.stock", "sold >= products.stock"]), SHARES: Q.shares },
        { ASLEEP: Q.asleep, SHORT: but(Q.short, ["GROUP BY products.id\nHAVING sold > products.stock", "GROUP BY products.id, orders.id\nHAVING sold > products.stock"]), SHARES: Q.shares },
        { ASLEEP: Q.asleep, SHORT: Q.short, SHARES: but(Q.shares, ["100.0 *", "100 *"]) },
        { ASLEEP: Q.asleep, SHORT: Q.short, SHARES: but(Q.shares, ["(SELECT SUM(revenue) FROM sales)", "(SELECT SUM(quantity * price) FROM lines)"]) },
      ].map(several),
      hints: [
        "ASLEEP: one row per customer, then keep those whose latest order is old. MAX(orders.placed) works on these texts, and HAVING keeps groups.",
        "SHORT: join products, lines and orders, keep June in WHERE, group by product, then compare the sum with the stock in HAVING. NULL never says yes.",
        "SHARES: first the revenue per category in WITH sales AS ( … ). Then 100.0 * revenue / (SELECT SUM(revenue) FROM sales).",
      ],
      docs: [["From a question to a query", "1. What is one row of the answer? 2. Which tables hold the facts? 3. Which rows count? 4. Which edges could go wrong: a missing value, the last day, two equal names?"], ["A query inside a query", "(SELECT SUM(revenue) FROM sales) gives one value, which you can use in a calculation."]],
      takeaway: "Decide what one row of the answer is. The rest follows.",
      skill: "python.sql-analysis.write",
      objectives: { test_short: "python.sql-joins.write", test_short_edges: "python.sql-queries.write" },
    }),
  ],
};
// Fields that are not set are absent, like in the other modules.
for (const e of MODULE8.exercises) for (const k of Object.keys(e)) if (e[k] === undefined) delete e[k];
