// Changing a database: UPDATE, DELETE, and the way back. The whole course only
// read until here, and this is where one missing word costs the most.
import { but, tests } from "./web-steps.mjs";

const READ = "python.sql-from-python.read";
const DB = `
def _shop(products):
    conn = sqlite3.connect(":memory:")
    conn.executescript("CREATE TABLE products (id INTEGER PRIMARY KEY, name TEXT, price REAL CHECK (price > 0)); CREATE TABLE price_history (product_id INTEGER, old_price REAL);")
    conn.executemany("INSERT INTO products VALUES (?, ?, ?)", products)
    conn.commit()
    return conn

def _prices(conn):
    return [tuple(row) for row in conn.execute("SELECT id, price FROM products ORDER BY id")]

def _history(conn):
    return [tuple(row) for row in conn.execute("SELECT product_id, old_price FROM price_history ORDER BY rowid")]
`;
const PRICE = `import sqlite3


def change_price(conn, product, price):
    with conn:
        row = conn.execute("SELECT price FROM products WHERE id = ?", (product,)).fetchone()
        if row is None:
            return False
        conn.execute("INSERT INTO price_history (product_id, old_price) VALUES (?, ?)", (product, row[0]))
        conn.execute("UPDATE products SET price = ? WHERE id = ?", (price, product))
    return True


conn = sqlite3.connect(":memory:")
conn.executescript("""
CREATE TABLE products (id INTEGER PRIMARY KEY, name TEXT, price REAL CHECK (price > 0));
CREATE TABLE price_history (product_id INTEGER, old_price REAL);
INSERT INTO products VALUES (1, 'Oak lamp', 45), (2, 'Pine shelf', 35), (3, 'Oak box', 12);
""")
print(change_price(conn, 1, 49))
print(conn.execute("SELECT id, name, price FROM products").fetchall())
print(conn.execute("SELECT * FROM price_history").fetchall())
`;
const FORGET = `import sqlite3


def forget_customer(conn, email):
    with conn:
        letters = conn.execute("DELETE FROM newsletter WHERE lower(email) = lower(?)", (email,)).rowcount
        orders = conn.execute("UPDATE orders SET name = NULL, email = NULL WHERE lower(email) = lower(?)", (email,)).rowcount
    return letters, orders


conn = sqlite3.connect(":memory:")
conn.executescript("""
CREATE TABLE newsletter (email TEXT, since TEXT);
CREATE TABLE orders (id INTEGER PRIMARY KEY, amount REAL, name TEXT, email TEXT);
INSERT INTO newsletter VALUES ('ada@example.com', '2025-03-01'), ('noor@example.com', '2025-04-12');
INSERT INTO orders VALUES (1, 45, 'Ada Lund', 'ada@example.com'), (2, 35, 'Noor Haddad', 'noor@example.com'), (3, 12, 'Ada Lund', 'Ada@Example.com');
""")
print(forget_customer(conn, "ada@example.com"))
print(conn.execute("SELECT * FROM newsletter").fetchall())
print(conn.execute("SELECT * FROM orders").fetchall())
`;
const SLOW = `import sqlite3


def prepare(conn):
    conn.execute("CREATE INDEX IF NOT EXISTS orders_placed ON orders (placed)")


def month_total(conn, month):
    row = conn.execute("SELECT COUNT(*), COALESCE(SUM(amount), 0) FROM orders WHERE placed >= ? AND placed < ?", (month + "-01", month + "-32")).fetchone()
    return tuple(row)


conn = sqlite3.connect(":memory:")
conn.execute("CREATE TABLE orders (id INTEGER PRIMARY KEY, placed TEXT, amount REAL)")
days = [f"{year}-{month:02}-{day:02} 18:30" for year in (2025, 2026) for month in range(1, 13) for day in range(1, 29)]
conn.executemany("INSERT INTO orders (placed, amount) VALUES (?, 20)", [(day,) for day in days])
prepare(conn)
print(month_total(conn, "2026-03"))
# How does the database find the rows? SCAN: it reads them all. SEARCH: it uses the index.
print(conn.execute("EXPLAIN QUERY PLAN SELECT amount FROM orders WHERE placed >= '2026-03-01' AND placed < '2026-03-32'").fetchall())
`;
const starter = (solution, from, to) => solution.slice(0, solution.indexOf(from) + from.length) + "\n    ...\n\n\n" + solution.slice(solution.indexOf(to));

export const CHANGE_STEPS = [
  {
    id: "py9.sql-every-price",
    version: 1,
    kind: "questions",
    mobile: ["py-sql-1"],
    title: "214 rows changed",
    concepts: ["sql-from-python"],
    goal: "Read what somebody types in the database of a shop, and say what each line really changes.",
    instructions: [
      "SELECT only reads. UPDATE changes the values of some rows, and DELETE removes rows. Nobody asks “are you sure?”: the line is executed at once.",
      "Emil wants to bring the price of the oak lamp to €49. Read the window, then answer. The words after -- are notes.",
    ],
    code: `shop> SELECT COUNT(*) FROM products;
214

shop> BEGIN;
shop> UPDATE products SET price = 49;
214 rows changed
shop> -- Oh no.
shop> ........            -- question 2

shop> SELECT id, name, price FROM products WHERE name = 'Oak lamp';
12 | Oak lamp | 45
shop> BEGIN;
shop> UPDATE products SET price = 49 WHERE id = 12;
1 row changed
shop> COMMIT;

shop> -- Remove the carts of visitors who gave no address.
shop> DELETE FROM carts WHERE email = NULL;
0 rows changed

shop> -- 10% off the shelves.
shop> UPDATE products SET price = price * 0.9 WHERE category = 'Shelves';
31 rows changed
shop> -- Did it work? Once more, to be sure.
shop> UPDATE products SET price = price * 0.9 WHERE category = 'Shelves';
31 rows changed`,
    questions: [
      { id: "q_all", prompt: "Why did the first UPDATE change 214 rows?", options: ["Because 214 products had a wrong price", "Because BEGIN takes all the tables at once", "Because no WHERE says which rows to change", "Because the oak lamp exists in 214 copies"], answer: 2, explain: "Without WHERE, UPDATE and DELETE take every row. This is correct SQL: the database cannot know that a word was forgotten.", skill: READ },
      { id: "q_undo", prompt: "What does Emil write in question 2, on the line with the points?", options: ["ROLLBACK;", "COMMIT;", "DELETE FROM products;", "UPDATE products SET price = 45;"], answer: 0, explain: "BEGIN opened a transaction: nothing is final before COMMIT. ROLLBACK puts all the prices back as they were at BEGIN.", skill: READ },
      { id: "q_look", prompt: "What is the use of the SELECT that comes before the second UPDATE?", options: ["It locks the row, so that nobody else can change it", "It is faster to change a row that was read before", "It keeps a copy of the old price in the database", "It shows which rows the WHERE finds, before they change"], answer: 3, explain: "Write the WHERE in a SELECT first. When the rows are the right ones, use it in the UPDATE. Then compare the number of rows changed: here, one.", skill: READ },
      { id: "q_null", prompt: "The DELETE of the carts removed nothing. Why?", options: ["A DELETE needs a COMMIT to find its rows", "NULL is equal to nothing, not even to NULL: write email IS NULL", "The table carts is empty, so there is nothing to remove", "The addresses are written in capital letters"], answer: 1, explain: "NULL means “not known”. The answer to email = NULL is never true, so no row is kept. The other carts were not in danger, but the work is not done.", skill: READ },
      { id: "q_twice", prompt: "A shelf cost €100. What does it cost at the end?", options: ["€90", "€80", "€81", "€100"], answer: 2, explain: "100 × 0.9 = 90, then 90 × 0.9 = 81. SET price = 49 can run twice without harm. SET price = price * 0.9 cannot. Read the table to check, and do not run the line again.", skill: READ },
      { id: "q_night", prompt: "Last night, a colleague changed all the prices without BEGIN, and closed the window. What can bring them back?", options: ["ROLLBACK, this morning, in a new window", "A copy of the database, made before the change", "The same UPDATE, with a minus sign", "Nothing can: the prices must be written again by hand"], answer: 1, explain: "Without BEGIN, most tools save each line at once. Then only a copy helps, or a table that keeps the old prices. Ask today when the last copy was made, and who has already tried to use it.", skill: READ },
    ],
    hints: ["For each line, look for three things: which table, which rows, and what the database answers.", "A transaction goes from BEGIN to COMMIT or ROLLBACK. Before the first one or after the second one, there is no way back.", "Follow one row only: the price of one shelf, line after line."],
    docs: [
      ["Work on a copy", "Try a dangerous line on a copy of the database first. Many shops keep one for this, with invented customers."],
      ["Ask an assistant, then read", "An assistant writes good SQL. Before you run its UPDATE or its DELETE, find the WHERE and say aloud which rows it keeps."],
      ["Less power is safer", "To make a report, use an account that can only read. Then a mistake cannot change anything."],
    ],
    takeaway: "Look with SELECT, open with BEGIN, change, read the number of rows, then COMMIT or ROLLBACK. It takes one more minute.",
  },
  {
    id: "py9.sql-price",
    version: 1,
    kind: "function",
    mobile: ["py-sql-1"],
    title: "One price changes, and only one",
    concepts: ["sql-from-python"],
    skill: "python.sql-from-python.write",
    goal: "Change one row of a table and keep a trace of the old value: both, or none.",
    instructions: [
      "The shop changes its prices by hand, and nobody knows what they were before. From now on, each change also writes the old price in the table price_history.",
      "Write change_price(conn, product, price). It writes the number of the product and its old price in price_history, gives the new price to this product only, and returns True.",
      "If this product does not exist, nothing changes and the function returns False.",
      "The database refuses a price of 0 or less: conn.execute then stops with an error. Let this error go out, but leave nothing half done: no line in price_history without its new price. When everything went well, the change must be saved.",
    ],
    starter: starter(PRICE, "def change_price(conn, product, price):", "conn = sqlite3.connect"),
    solution: PRICE,
    tests: tests(`import sqlite3
${DB}
START = [(1, "Oak lamp", 45.0), (2, "Pine shelf", 35.0), (3, "Oak box", 12.0)]

def test_one_price():
    """This product has its new price, and the others keep theirs."""
    conn = _shop(START)
    got = change_price(conn, 1, 49)
    assert _prices(conn) == [(1, 49), (2, 35), (3, 12)], f"Only product 1 goes to 49. The table now holds: {_prices(conn)}."
    assert got is True, f"The price has changed: True is expected. Yours: {got!r}."

def test_old_price():
    """The old price is kept, change after change."""
    conn = _shop(START)
    for product, price in [(1, 49), (3, 15), (1, 52)]:
        change_price(conn, product, price)
    assert _history(conn) == [(1, 45), (3, 12), (1, 49)], f"price_history must hold (1, 45), (3, 12), then (1, 49): the prices before each change. Yours: {_history(conn)}."

def test_unknown_product():
    """A product that does not exist changes nothing. Its number is a value, and never a piece of SQL."""
    for product in [99, "1 OR 1=1", None]:
        conn = _shop(START)
        got = change_price(conn, product, 49)
        assert _prices(conn) == [(1, 45), (2, 35), (3, 12)] and _history(conn) == [], f"No product has the number {product!r}: nothing must change. Prices: {_prices(conn)}, history: {_history(conn)}."
        assert got is False, f"No product has the number {product!r}: False is expected. Yours: {got!r}."

def test_saved():
    """The change is saved: it stays if the program stops just after."""
    conn = _shop(START)
    change_price(conn, 2, 39)
    conn.rollback()
    assert _prices(conn)[1] == (2, 39), "The change was not saved: if the program stops now, the price goes back to 35. Use with conn: around the two changes, or conn.commit() after them."
    assert _history(conn) == [(2, 35)], "The new price is saved, and its line in price_history is not."

def test_both_or_none():
    """When the database refuses the new price, no line stays in the history."""
    conn = _shop(START)
    try:
        change_price(conn, 1, 0)
        refused = False
    except sqlite3.Error:
        refused = True
    conn.commit()
    assert _history(conn) == [], f"The price was refused, but price_history says that it changed: {_history(conn)}. The two changes must be in the same transaction."
    assert _prices(conn) == [(1, 45), (2, 35), (3, 12)], f"The price was refused: nothing must change. Prices: {_prices(conn)}."
    assert refused, "The database refuses a price of 0, and your function hides it. Let the error go out."

def test_another_shop():
    """Other products and other prices, different at every test run."""
    r = _random.Random(SEED)
    for _ in range(12):
        ids = r.sample(range(1, 60), 5)
        conn = _shop([(i, "Lamp", float(r.randint(5, 90))) for i in ids])
        prices, history = dict(_prices(conn)), []
        for _ in range(6):
            product, price = r.choice(ids + [77]), r.randint(100, 200)
            if product in prices:
                history.append((product, prices[product]))
                prices[product] = price
            assert change_price(conn, product, price) is (product in prices), f"Product {product}, among {sorted(ids)}: {product in prices} is expected."
        assert _prices(conn) == sorted(prices.items()), f"Prices expected: {sorted(prices.items())}. Yours: {_prices(conn)}."
        assert _history(conn) == history, f"History expected: {history}. Yours: {_history(conn)}."`),
    wrong: [
      but(PRICE, ["UPDATE products SET price = ? WHERE id = ?\", (price, product)", "UPDATE products SET price = ?\", (price,)"]),
      but(PRICE, ["(product, row[0])", "(product, price)"]),
      but(PRICE, ["    with conn:", "    if True:"]),
      but(PRICE, ["    with conn:", "    if True:"], ["    return True", "    conn.commit()\n    return True"]),
      but(PRICE, ["            return False", "            return True"]),
      but(PRICE, ['"SELECT price FROM products WHERE id = ?", (product,)', 'f"SELECT price FROM products WHERE id = {product}"'], ['"UPDATE products SET price = ? WHERE id = ?", (price, product)', 'f"UPDATE products SET price = {price} WHERE id = {product}"']),
      but(PRICE, ["        if row is None:\n            return False\n", "        row = row or (0,)\n"]),
    ],
    hints: [
      "Three steps: read the old price with a SELECT, write it in price_history, then change the price. The first step also says if the product exists: fetchone() gives None when no row is found.",
      "Put the steps inside with conn: — at the end of the block, everything is saved. If an error happens inside, everything is undone, and the error goes out.",
      "Never put a value into the text of the SQL. Write ? in its place, and give the values after it: conn.execute(\"UPDATE … WHERE id = ?\", (product,)). The comma matters when there is one value.",
    ],
    docs: [
      ["with conn:", "conn is the connection to the database. The block after with conn: is one transaction: COMMIT at the end, or ROLLBACK after an error. It does not close the connection."],
      ["How many rows?", "conn.execute(\"UPDATE …\").rowcount gives the number of rows that were changed. If you expect 1 and read 0 or 214, stop."],
      ["CHECK", "price REAL CHECK (price > 0) is a rule of the table. The database applies it to every program, also to the one that forgets."],
    ],
    takeaway: "Two changes that belong together go into one transaction. Otherwise, one day, the program stops between them.",
  },
  {
    id: "py9.sql-forget",
    version: 1,
    kind: "function",
    mobile: ["py-sql-1"],
    title: "A customer asks to be forgotten",
    concepts: ["sql-from-python"],
    skill: "python.sql-from-python.write",
    goal: "Remove a person from the tables of a shop, and keep the figures of the shop right.",
    instructions: [
      "Ada writes: “Please delete my data.” Her address is in the list of the newsletter, and on her orders. The newsletter does not need her any more. The orders do: without their amounts, the accounts of the year are wrong.",
      "Write forget_customer(conn, email). In the table newsletter, delete the rows with this address. In the table orders, keep the rows, but empty the name and the address: put NULL in their place.",
      "Capital letters make no difference: Ada@Example.com and ada@example.com are the same person here. Every other sign counts.",
      "Return two numbers: the rows deleted from newsletter, then the orders that were emptied. Save the two changes together. Nobody else must be touched.",
    ],
    starter: starter(FORGET, "def forget_customer(conn, email):", "conn = sqlite3.connect"),
    solution: FORGET,
    tests: tests(`import sqlite3

def _shop(letters, orders):
    conn = sqlite3.connect(":memory:")
    conn.executescript("CREATE TABLE newsletter (email TEXT, since TEXT); CREATE TABLE orders (id INTEGER PRIMARY KEY, amount REAL, name TEXT, email TEXT);")
    conn.executemany("INSERT INTO newsletter VALUES (?, '2025-03-01')", [(e,) for e in letters])
    conn.executemany("INSERT INTO orders VALUES (?, ?, ?, ?)", orders)
    conn.commit()
    return conn

def _letters(conn):
    return [row[0] for row in conn.execute("SELECT email FROM newsletter ORDER BY rowid")]

def _orders(conn):
    return [tuple(row) for row in conn.execute("SELECT id, amount, name, email FROM orders ORDER BY id")]

def _two(got):
    assert got is not None and got is not ..., "Your function gives nothing back. Is the return missing?"
    assert isinstance(got, (tuple, list)) and len(got) == 2, f"Two numbers are expected: return letters, orders. Yours: {got!r}."
    return tuple(got)

ORDERS = [(1, 45.0, "Ada Lund", "ada@example.com"), (2, 35.0, "Noor Haddad", "noor@example.com"), (3, 12.0, "Ada Lund", "Ada@Example.com"), (4, 90.0, None, None)]
LETTERS = ["ada@example.com", "noor@example.com"]

def test_newsletter():
    """The address leaves the newsletter, and the others stay."""
    conn = _shop(LETTERS, ORDERS)
    forget_customer(conn, "ada@example.com")
    assert _letters(conn) == ["noor@example.com"], f"Only noor@example.com stays in the newsletter. Yours: {_letters(conn)}."

def test_orders():
    """The orders stay with their amounts, without the name and the address."""
    conn = _shop(LETTERS, ORDERS)
    forget_customer(conn, "ada@example.com")
    got = _orders(conn)
    assert [row[:2] for row in got] == [(1, 45), (2, 35), (3, 12), (4, 90)], f"The four orders and their amounts must stay. Yours: {got}."
    assert got[0][2:] == (None, None) and got[2][2:] == (None, None), f"Orders 1 and 3 are Ada's: name and address must be NULL, which Python shows as None. Yours: {got[0]} and {got[2]}."
    assert got[1] == ORDERS[1], f"The order of Noor must not change. Yours: {got[1]}."

def test_numbers():
    """The two numbers say what was done, also when there was nothing to do."""
    conn = _shop(LETTERS, ORDERS)
    for email, expected in [("ADA@example.com", (1, 2)), ("ada@example.com", (0, 0)), ("noor@example.com", (1, 1)), ("lin@example.com", (0, 0))]:
        got = _two(forget_customer(conn, email))
        assert got == expected, f"For {email}, {expected} is expected: rows of the newsletter, then orders. Yours: {got}."

def test_nobody_else():
    """An address that only looks like this one is not touched."""
    people = ["a_da@example.com", "axda@example.com", "a_da@example.com.uk", "' OR 1=1 --", "%"]
    for email in ["a_da@example.com", "%", "' OR 1=1 --"]:
        conn = _shop(people, [(i, 10.0, "Somebody", e) for i, e in enumerate(people)])
        forget_customer(conn, email)
        assert _letters(conn) == [e for e in people if e != email], f"We forget {email!r} only. Still in the newsletter: {_letters(conn)}."
        assert [row[3] for row in _orders(conn)] == [None if e == email else e for e in people], f"We forget {email!r} only. Addresses on the orders: {[row[3] for row in _orders(conn)]}."

def test_saved():
    """The two changes are saved: they stay if the program stops just after."""
    conn = _shop(LETTERS, ORDERS)
    forget_customer(conn, "ada@example.com")
    conn.rollback()
    assert _letters(conn) == ["noor@example.com"] and _orders(conn)[0][3] is None, "The changes were not saved: if the program stops now, Ada is back. Use with conn: around them, or conn.commit() after them."

def test_together():
    """If the orders cannot be changed, Ada stays in the newsletter too: the work is done again later, from the start."""
    conn = _shop(LETTERS, ORDERS)
    conn.executescript("CREATE TRIGGER closed BEFORE UPDATE ON orders BEGIN SELECT RAISE(ABORT, 'The accounts are closed tonight'); END;")
    try:
        forget_customer(conn, "ada@example.com")
        refused = False
    except sqlite3.Error:
        refused = True
    conn.commit()
    assert _letters(conn) == LETTERS, f"The orders were refused, and the newsletter changed all the same: {_letters(conn)}. Put the two changes in the same transaction."
    assert refused, "The database refused to change the orders, and your function hides it. Let the error go out."

def test_another_shop():
    """Other people, different at every test run."""
    r = _random.Random(SEED)
    for _ in range(15):
        people = [f"{n}{r.randint(1, 99)}@example.com" for n in ("lin", "max", "zoe")]
        letters = [r.choice([p, p.upper()]) for p in people if r.random() < 0.7]
        orders = [(i, float(r.randint(5, 90)), "Name", r.choice(people + [None])) for i in range(1, 9)]
        conn, gone = _shop(letters, orders), r.choice(people)
        got = _two(forget_customer(conn, gone))
        mine = [o for o in orders if o[3] == gone]
        expected = (sum(e.lower() == gone for e in letters), len(mine))
        assert got == expected, f"For {gone}, {expected} is expected. Yours: {got}."
        assert _letters(conn) == [e for e in letters if e.lower() != gone], f"Newsletter after {gone} has left: {_letters(conn)}."
        assert _orders(conn) == [(i, a, None, None) if e == gone else (i, a, n, e) for i, a, n, e in orders], f"Orders after {gone} has left: {_orders(conn)}."`),
    wrong: [
      but(FORGET, ["DELETE FROM newsletter WHERE lower(email) = lower(?)", "DELETE FROM newsletter WHERE email = ?"]),
      but(FORGET, ["email = NULL WHERE lower(email) = lower(?)", "email = NULL WHERE email = ?"]),
      but(FORGET, ["DELETE FROM newsletter WHERE lower(email) = lower(?)", "DELETE FROM newsletter WHERE email LIKE ?"]),
      but(FORGET, ["UPDATE orders SET name = NULL, email = NULL WHERE", "DELETE FROM orders WHERE"]),
      but(FORGET, ["SET name = NULL, email = NULL", "SET email = NULL"]),
      but(FORGET, ["SET name = NULL, email = NULL", "SET name = '', email = ''"]),
      but(FORGET, ["    with conn:", "    if True:"]),
      but(FORGET, ["    with conn:", "    if True:"], ["(email,)).rowcount\n        orders", "(email,)).rowcount\n        conn.commit()\n        orders"], ["    return letters, orders", "    conn.commit()\n    return letters, orders"]),
      but(FORGET, ["return letters, orders", "return orders, letters"]),
    ],
    hints: [
      "Two different changes: DELETE FROM newsletter removes rows, and UPDATE orders SET … empties two columns. Both need the same WHERE.",
      "lower(email) = lower(?) compares two addresses without looking at the capitals. LIKE is dangerous here: for it, _ and % mean “any sign”, and _ is common in addresses.",
      "conn.execute(…).rowcount gives the number of rows that were changed. Keep it for each of the two lines, and put both lines inside with conn:.",
    ],
    docs: [
      ["Where else is Ada?", "In a real shop, look also in the copies, the exports on a computer, the tool that sends the e-mails and the messages of the support team. Make this list before the first request."],
      ["What must stay", "The law asks a shop to keep its invoices for years, and an invoice carries a name. What is kept, where and for how long is decided with the accountant or a lawyer, and not in a program."],
      ["Is it really Ada?", "Before you delete, check that the message comes from the owner of the address. Otherwise anybody can remove a customer."],
    ],
    takeaway: "To delete is not always to remove a row. First ask who still needs it, and for what: then take away only the person.",
  },
  {
    id: "py9.sql-slow",
    version: 1,
    kind: "debug",
    mobile: ["py-sql-1"],
    title: "Repair: the report that reads everything",
    concepts: ["sql-queries"],
    skill: "python.sql-queries.debug",
    goal: "Make a query read one month of orders instead of the whole table, without changing its result.",
    instructions: [
      "The report of the month was immediate two years ago. Today it takes a minute, and the table grows each day. The result is right: only the way to find it is slow.",
      "To find a word in a book, you can read every page, or open the index at the end. A database does the same. Without an index on the date, it reads all the orders. With one, it goes straight to March.",
      "Write prepare(conn): it creates an index on the column placed of the table orders. It can be called again each morning without an error.",
      "An index sorts the dates as they are written. substr(placed, 1, 7) makes another text for each row, so the index is of no use. Repair month_total(conn, month): compare the column placed itself with the start and the end of the month. The result stays the same, also for the last evening of the month and for a month without orders.",
    ],
    starter: `import sqlite3


def prepare(conn):
    pass


def month_total(conn, month):
    row = conn.execute("SELECT COUNT(*), COALESCE(SUM(amount), 0) FROM orders WHERE substr(placed, 1, 7) = ?", (month,)).fetchone()
    return tuple(row)


conn = sqlite3.connect(":memory:")
conn.execute("CREATE TABLE orders (id INTEGER PRIMARY KEY, placed TEXT, amount REAL)")
days = [f"{year}-{month:02}-{day:02} 18:30" for year in (2025, 2026) for month in range(1, 13) for day in range(1, 29)]
conn.executemany("INSERT INTO orders (placed, amount) VALUES (?, 20)", [(day,) for day in days])
prepare(conn)
print(month_total(conn, "2026-03"))
# How does the database find the rows? SCAN: it reads them all. SEARCH: it uses the index.
print(conn.execute("EXPLAIN QUERY PLAN SELECT amount FROM orders WHERE placed >= '2026-03-01' AND placed < '2026-03-32'").fetchall())
`,
    solution: SLOW,
    tests: tests(`import sqlite3

def _shop(orders):
    conn = sqlite3.connect(":memory:")
    conn.execute("CREATE TABLE orders (id INTEGER PRIMARY KEY, placed TEXT, amount REAL)")
    conn.executemany("INSERT INTO orders (placed, amount) VALUES (?, ?)", orders)
    conn.commit()
    return conn

ORDERS = [("2026-02-28 23:59", 10.0), ("2026-03-01 00:00", 20.0), ("2026-03-15 12:00", 30.0), ("2026-03-31 23:59", 40.0), ("2026-04-01 00:00", 50.0), ("2025-03-10 09:00", 60.0), ("2026-12-31 22:10", 70.0), ("2027-01-01 00:05", 80.0)]

def _total(conn, month, expected):
    got = month_total(conn, month)
    assert got is not None and got is not ..., "month_total gives nothing back. Is the return missing?"
    assert isinstance(got, (tuple, list)) and len(got) == 2, f"Two values are expected: the number of orders, then their total. Yours: {got!r}."
    assert tuple(got) == expected, f"For {month}, {expected} is expected. Yours: {tuple(got)}."

def test_same_result():
    """The month has the same orders as before, from its first minute to its last evening."""
    conn = _shop(ORDERS)
    prepare(conn)
    _total(conn, "2026-03", (3, 90))
    _total(conn, "2026-12", (1, 70))
    _total(conn, "2026-07", (0, 0))

def test_prepare_again():
    """The index is made once. Calling prepare again changes nothing and stops nothing."""
    conn = _shop(ORDERS)
    prepare(conn)
    try:
        prepare(conn)
    except sqlite3.Error as error:
        raise AssertionError(f"The second call of prepare stops with: {error}. Add IF NOT EXISTS.")
    assert conn.execute("SELECT COUNT(*) FROM orders").fetchone()[0] == len(ORDERS), "prepare must not change the orders."
    assert any(row[2] == "placed" for index in conn.execute("PRAGMA index_list(orders)").fetchall() for row in conn.execute(f'PRAGMA index_info("{index[1]}")') if row[0] == 0), "No index of the table orders starts with the column placed."

def test_reads_the_month_only():
    """The database goes straight to the month, and does not read all the orders."""
    conn = _shop(ORDERS)
    prepare(conn)
    asked = []
    conn.set_trace_callback(asked.append)
    month_total(conn, "2026-03")
    conn.set_trace_callback(None)
    asked = [sql for sql in asked if sql.strip().upper().startswith(("SELECT", "WITH"))]
    assert asked, "month_total does not ask the database anything."
    for sql in asked:
        plan = "; ".join(row[3] for row in conn.execute("EXPLAIN QUERY PLAN " + sql))
        assert "SCAN" not in plan, f"The database still reads all the orders. Its plan: {plan}. Is there an index on placed? Does the query compare placed itself, without substr, strftime or LIKE?"

def test_other_years():
    """Other orders, different at every test run."""
    r = _random.Random(SEED)
    orders = [(f"{r.randint(2024, 2026)}-{r.randint(1, 12):02}-{r.randint(1, 28):02} {r.randint(0, 23):02}:{r.randint(0, 59):02}", float(r.randint(5, 90))) for _ in range(400)]
    conn = _shop(orders)
    prepare(conn)
    for _ in range(10):
        month = f"{r.randint(2024, 2026)}-{r.randint(1, 12):02}"
        mine = [amount for placed, amount in orders if placed.startswith(month)]
        _total(conn, month, (len(mine), sum(mine)))`),
    wrong: [
      but(SLOW, ["WHERE placed >= ? AND placed < ?\", (month + \"-01\", month + \"-32\")", "WHERE substr(placed, 1, 7) = ?\", (month,)"]),
      but(SLOW, ["WHERE placed >= ? AND placed < ?\", (month + \"-01\", month + \"-32\")", "WHERE placed LIKE ?\", (month + \"%\",)"]),
      but(SLOW, ["placed < ?", "placed <= ?"], ["month + \"-32\"", "month + \"-31\""]),
      but(SLOW, ["month + \"-01\"", "month + \"-02\""]),
      but(SLOW, ["IF NOT EXISTS ", ""]),
      but(SLOW, ["orders (placed)", "orders (amount)"]),
      but(SLOW, ["COALESCE(SUM(amount), 0)", "SUM(amount)"]),
      but(SLOW, ["    conn.execute(\"CREATE INDEX", "    return\n    conn.execute(\"CREATE INDEX"]),
    ],
    hints: [
      "Two repairs are needed: the index, and a WHERE that can use it. One alone changes nothing. Run the program and read its last line: SCAN or SEARCH?",
      "CREATE INDEX IF NOT EXISTS orders_placed ON orders (placed). The first name is yours, and the table and its column come after ON.",
      "The dates are texts, and they sort well. March goes from \"2026-03-01\" up to \"2026-03-32\", which no day reaches: placed >= ? AND placed < ?.",
    ],
    docs: [
      ["Why not an index on every column?", "Each index is one more list to keep in order: every new order is written there too. Make one for the columns that you search or join often."],
      ["One question, and not a thousand", "A page that asks the database once for each customer is slow with any index. Ask once, with JOIN or GROUP BY."],
      ["Measure first", "Before you repair, ask for the plan of the slowest query. In SQLite, write EXPLAIN QUERY PLAN before it. PostgreSQL and MySQL have EXPLAIN."],
    ],
    takeaway: "A slow report is rarely a slow machine. Look at how many rows are read, and at how many were needed.",
  },
];
