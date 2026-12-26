// First steps with files: read the lines, read a table, write a table. One idea
// per activity, before "From a CSV file to another", which asks for all three
// at once. Files live in /data, and are put back at each run.
import { but, tests } from "./web-steps.mjs";

const step = (e) => ({ version: 1, kind: "function", mobile: ["py-13"], concepts: ["files-and-paths", "csv-and-json-stdlib"], skill: "python.csv-and-json-stdlib.write", ...e });

const S = {
  lines: `def read_messages(path):
    messages = []
    with open(path, encoding="utf-8") as f:
        for line in f:
            text = line.strip()
            if text:
                messages.append(text)
    return messages


for message in read_messages("/data/messages.txt"):
    print("-", message)
`,
  rows: `import csv


def revenue(path):
    total = 0
    with open(path, newline="", encoding="utf-8") as f:
        for row in csv.DictReader(f):
            total += int(row["quantity"]) * float(row["price"])
    return total


print(revenue("/data/sales.csv"))
`,
  write: `import csv


def save_prices(path, prices):
    with open(path, "w", newline="", encoding="utf-8") as f:
        w = csv.DictWriter(f, fieldnames=["product", "price"])
        w.writeheader()
        for product, price in prices.items():
            w.writerow({"product": product, "price": f"{price:.2f}"})


save_prices("/data/prices.csv", {"Oak lamp": 24, "Shelf, white": 39.5})
print(open("/data/prices.csv", encoding="utf-8").read())
`,
  french: `import csv


def revenue_by_product(path):
    result = {}
    with open(path, newline="", encoding="utf-8-sig") as f:
        for row in csv.DictReader(f, delimiter=";"):
            text = row["Montant"].replace("\u00a0", "").replace("\u202f", "").replace(" ", "")
            amount = float(text.replace(",", "."))
            result[row["Produit"]] = result.get(row["Produit"], 0) + amount
    return result


print(revenue_by_product("/data/ventes.csv"))
`,
};

export const FILE_STEPS = [
  step({
    id: "py9.file-lines",
    title: "A file, line by line",
    goal: "Open a text file and bring its lines into a list.",
    instructions: [
      "/data/messages.txt holds the messages of the night, one on each line. Some lines are empty.",
      "with open(path, encoding=\"utf-8\") as f: opens the file under the name f, and closes it when the lines under it are finished. Then for line in f: gives the lines, one after the other.",
      "Each line still holds its end, an invisible sign written \\n. text.strip() takes it away, with the spaces around.",
      "Write read_messages(path). It returns the list of the messages, in order, without the empty lines.",
    ],
    starter: `def read_messages(path):
    ...


print(read_messages("/data/messages.txt"))
`,
    solution: S.lines,
    files: { "messages.txt": "Where is my lamp?\n\nDo you have the oak table in white?\n   \nThe café near you is lovely. Thank you!\n" },
    tests: tests(`
def _file(text):
    with open("/data/_test.txt", "w", encoding="utf-8", newline="") as f:
        f.write(text)
    return "/data/_test.txt"

def test_example():
    """The three messages of the night."""
    _first_difference(read_messages("/data/messages.txt"), ["Where is my lamp?", "Do you have the oak table in white?", "The café near you is lovely. Thank you!"], "Message")

def test_other_file():
    """Another file: the function must open the path that it receives."""
    _first_difference(read_messages(_file("One\\nTwo\\n")), ["One", "Two"], "Message")

def test_empty_lines():
    """Empty lines, and lines that only hold spaces, are not messages."""
    _first_difference(read_messages(_file("\\n  \\nHello\\n\\n\\n Bye \\n")), ["Hello", "Bye"], "Message")

def test_last_line():
    """The last line may have no end. An empty file gives an empty list."""
    _first_difference(read_messages(_file("Hello\\nBye")), ["Hello", "Bye"], "Message")
    _first_difference(read_messages(_file("")), [], "Message")

def test_new_file():
    """Another night, different at every test run."""
    r = _random.Random(SEED)
    lines = [r.choice(["", "  ", "Where is it?", "Merci à vous", "I love it", "Blue or white?"]) + (f" {n}" if r.random() < 0.6 else "") for n in range(20)]
    _first_difference(read_messages(_file("\\n".join(lines) + "\\n")), [x.strip() for x in lines if x.strip()], "Message")`),
    wrong: [
      but(S.lines, ["line.strip()", "line"]),
      but(S.lines, ["            if text:\n                messages.append(text)", "            messages.append(text)"]),
      but(S.lines, ["line.strip()", 'line.strip("\\n")']),
      but(S.lines, ["    return messages", "            return messages"]),
      but(S.lines, ["open(path,", 'open("/data/messages.txt",']),
      but(S.lines, ["line.strip()", "line[:-1].strip()"]),
    ],
    hints: [
      "Start with an empty list. For each line: take the end away, and add the text to the list if something is left.",
      "text = line.strip() then if text: an empty text counts as false.",
      "messages.append(text) goes under the if. return messages goes at the end of the function, not inside the loop.",
    ],
    docs: [["with", "The file is closed for you, even when an error stops the program."], ["encoding=\"utf-8\"", "Says how the letters are written in the file. Without it, é can become Ã© on some computers."], ["Files here", "Your program can read and write in /data. The files come back as they were at each run."]],
    takeaway: "Open with with, read line by line, and take the end of the line away. The same four lines read a file of ten lines or of a million.",
  }),
  step({
    id: "py9.file-rows",
    title: "A table in a file",
    goal: "Read a CSV file: each line becomes a dictionary.",
    instructions: [
      "Most tools can export a table as CSV: one line for each row, with a comma between the columns. The first line gives the names of the columns.",
      "csv.DictReader(f) reads the open file. Each row is a dictionary: row[\"product\"], row[\"quantity\"], row[\"price\"]. Every value is a text, also the numbers.",
      "Write revenue(path). It returns the sum of quantity × price of all the rows. A price can have decimals.",
    ],
    starter: `import csv


def revenue(path):
    ...


# this shows the rows, to see what you receive
with open("/data/sales.csv", newline="", encoding="utf-8") as f:
    for row in csv.DictReader(f):
        print(row)

print(revenue("/data/sales.csv"))
`,
    solution: S.rows,
    files: { "sales.csv": 'product,quantity,price\nOak lamp,2,24\n"Shelf, white",1,39.50\nOak box,3,12\n' },
    tests: tests(`
import csv as _csv

def _file(columns, rows):
    with open("/data/_test.csv", "w", encoding="utf-8", newline="") as f:
        w = _csv.writer(f)
        w.writerow(columns)
        w.writerows(rows)
    return "/data/_test.csv"

def _money(path, expected):
    got = revenue(path)
    assert got is not None and got is not ..., "Your function gives nothing back. Is the return missing?"
    assert isinstance(got, (int, float)), f"A number is expected. Yours is: {got!r}."
    assert abs(got - expected) < 0.001, f"{expected:.2f} is expected. Yours is {got:.2f}."

def test_example():
    """2 × 24 + 1 × 39.50 + 3 × 12 = 123.50."""
    _money("/data/sales.csv", 123.5)

def test_order_of_the_columns():
    """Another export, with the columns in another order and one more. The names decide."""
    _money(_file(["price", "country", "product", "quantity"], [[10, "FR", "Oak lamp", 3], [2.5, "BE", "Oak box", 4]]), 40)

def test_comma_in_a_name():
    """A comma inside a name, between quotes, is not a new column."""
    _money(_file(["product", "quantity", "price"], [["Table, oak, large", 1, 200], ["Lamp", 2, 10]]), 220)

def test_no_sale():
    """Only the names of the columns: the revenue is 0."""
    _money(_file(["product", "quantity", "price"], []), 0)

def test_new_file():
    """Other sales, different at every test run."""
    r = _random.Random(SEED)
    rows = [[r.choice(["Oak lamp", "Shelf, white", "Box"]), r.randint(1, 5), r.randint(100, 9000) / 100] for _ in range(20)]
    _money(_file(["product", "quantity", "price"], rows), sum(q * p for _, q, p in rows))`),
    wrong: [
      but(S.rows, ['int(row["quantity"]) * float(row["price"])', 'float(row["price"])']),
      but(S.rows, ['float(row["price"])', 'int(float(row["price"]))']),
      but(S.rows, ['int(row["quantity"]) * float(row["price"])', 'row["quantity"] * row["price"]']),
      but(S.rows, ["for row in csv.DictReader(f):\n            total += int(row[\"quantity\"]) * float(row[\"price\"])", "next(f)\n        for line in f:\n            cells = line.split(\",\")\n            total += int(cells[1]) * float(cells[2])"]),
      but(S.rows, ["for row in csv.DictReader(f):\n            total += int(row[\"quantity\"]) * float(row[\"price\"])", "for row in list(csv.reader(f))[1:]:\n            total += int(row[1]) * float(row[2])"]),
      but(S.rows, ["    return total", "            return total"]),
    ],
    hints: [
      "Start with total = 0. For each row, add its amount.",
      "row[\"quantity\"] is \"2\", a text. int(row[\"quantity\"]) is the number 2. For a price with decimals, use float.",
      "total += int(row[\"quantity\"]) * float(row[\"price\"]), then return total after the loop.",
    ],
    docs: [["Why not line.split(\",\")?", "In \"Shelf, white\", the comma belongs to the name. The csv module knows the quotes, and split does not."], ["newline=\"\"", "The csv module looks after the ends of lines itself. Always write it when you open a CSV file."]],
    takeaway: "Use the names of the columns, not their places. The day someone adds a column to the export, your program still works.",
    objectives: { test_example: "python.variables-and-types.write" },
  }),
  step({
    id: "py9.file-write",
    title: "Write a file of your own",
    goal: "Put a dictionary of prices in a CSV file that a spreadsheet can open.",
    instructions: [
      "To write, open the file with \"w\": open(path, \"w\", newline=\"\", encoding=\"utf-8\"). If the file exists, what it held is lost.",
      "w = csv.DictWriter(f, fieldnames=[\"product\", \"price\"]) prepares the table. w.writeheader() writes the names of the columns. w.writerow({\"product\": …, \"price\": …}) writes one row.",
      "Write save_prices(path, prices). prices gives the price of each product. The file has the columns product and price, one row for each product in the same order, and prices with two decimals.",
    ],
    starter: `import csv


def save_prices(path, prices):
    ...


save_prices("/data/prices.csv", {"Oak lamp": 24, "Shelf, white": 39.5})
print(open("/data/prices.csv", encoding="utf-8").read())
`,
    solution: S.write,
    tests: tests(`
import csv as _csv
import os as _os

def _saved(prices, name="/data/_new.csv", keep=False):
    if not keep and _os.path.exists(name):
        _os.remove(name)
    save_prices(name, dict(prices))
    assert _os.path.exists(name), "There is no file at the path that was given."
    with open(name, encoding="utf-8", newline="") as f:
        rows = list(_csv.reader(f))
    assert rows, "The file is empty. Was it closed? Use with."
    assert rows[0] == ["product", "price"], f"The first line must hold product and price. Yours holds: {rows[0]!r}."
    return rows[1:]

def test_example():
    """One row for each product, and two decimals."""
    _first_difference(_saved({"Oak lamp": 24, "Oak box": 12.5}), [["Oak lamp", "24.00"], ["Oak box", "12.50"]], "Row")

def test_comma_in_a_name():
    """A name with a comma stays in one column."""
    _first_difference(_saved({"Shelf, white": 39.5, 'Lamp "Moon"': 8}), [["Shelf, white", "39.50"], ['Lamp "Moon"', "8.00"]], "Row")

def test_twice():
    """A new price list takes the place of the old one."""
    _saved({"Old lamp": 5, "Old box": 6})
    _first_difference(_saved({"Oak lamp": 24}, keep=True), [["Oak lamp", "24.00"]], "Row")

def test_nothing_to_sell():
    """No product: only the names of the columns."""
    _first_difference(_saved({}), [], "Row")

def test_new_prices():
    """Other prices, different at every test run."""
    r = _random.Random(SEED)
    prices = {f"{r.choice(['Oak', 'Pine', 'Crème, large'])} {n}": r.choice([r.randint(1, 900), r.randint(100, 90000) / 100]) for n in range(12)}
    _first_difference(_saved(prices), [[name, f"{price:.2f}"] for name, price in prices.items()], "Row")`),
    wrong: [
      but(S.write, ['f"{price:.2f}"', "price"]),
      but(S.write, ["        w.writeheader()\n", ""]),
      but(S.write, ['open(path, "w"', 'open(path, "a"']),
      but(S.write, ["        w = csv.DictWriter(f, fieldnames=[\"product\", \"price\"])\n        w.writeheader()\n        for product, price in prices.items():\n            w.writerow({\"product\": product, \"price\": f\"{price:.2f}\"})", "        f.write(\"product,price\\n\")\n        for product, price in prices.items():\n            f.write(f\"{product},{price:.2f}\\n\")"]),
      but(S.write, ["def save_prices(path, prices):\n    with open(path,", "def save_prices(path, prices):\n    with open(\"/data/prices.csv\","]),
      but(S.write, ["prices.items()", "sorted(prices.items())"]),
    ],
    hints: [
      "The order is: open, prepare the table, write the names of the columns, then one row for each product.",
      "for product, price in prices.items(): gives the two parts of each pair.",
      "w.writerow({\"product\": product, \"price\": f\"{price:.2f}\"}). :.2f writes two decimals, also for 24.",
    ],
    docs: [["\"w\" and \"a\"", "\"w\" starts an empty file. \"a\" writes after what is there. Without a letter, the file can only be read."], ["Before you replace a file", "\"w\" empties the file at once, before your program has written anything. When the old file matters, write under another name first."]],
    takeaway: "Let the csv module write the commas and the quotes. A file written by hand works until the first name with a comma.",
    objectives: { test_nothing_to_sell: "python.data-validation.write", test_new_prices: "python.string-formatting.write" },
  }),
];

// After "From a CSV file to another": the same work, on the file that a French
// spreadsheet really gives.
export const FILE_EXPORTS = [
  step({
    id: "py9.file-french",
    title: "The export of a French spreadsheet",
    concepts: ["csv-and-json-stdlib", "data-validation", "string-methods"],
    goal: "Read a file with semicolons, decimal commas and an invisible sign at the start.",
    instructions: [
      "/data/ventes.csv comes from a spreadsheet in French. Run the start code: the names of the columns are not what you expect.",
      "Three things are different. The columns are separated by a semicolon. An amount is written 1 234,50: a space for the thousands, a comma for the decimals. And the file starts with an invisible sign, which sticks to the name of the first column.",
      "csv.DictReader(f, delimiter=\";\") reads the semicolons. encoding=\"utf-8-sig\" takes away the invisible sign.",
      "Write revenue_by_product(path). It returns a dictionary: for each Produit, the sum of its Montant, as a number. The space can be a normal one or one of the two that never cut a line, written \"\\u00a0\" and \"\\u202f\".",
    ],
    starter: `import csv


def revenue_by_product(path):
    ...


with open("/data/ventes.csv", newline="", encoding="utf-8") as f:
    for row in csv.DictReader(f):
        print(row)

print(revenue_by_product("/data/ventes.csv"))
`,
    solution: S.french,
    files: { "ventes.csv": "\ufeffProduit;Date;Montant\nTable en chêne;05/01/2026;1\u202f234,50\nLampe;06/01/2026;24,00\nTable en chêne;09/01/2026;980\n\"Étagère; blanche\";12/01/2026;39,5\n" },
    tests: tests(`
def _file(rows, columns=("Produit", "Date", "Montant"), start="\\ufeff"):
    with open("/data/_test.csv", "w", encoding="utf-8", newline="") as f:
        f.write(start + ";".join(columns) + "\\r\\n" + "".join(";".join(row) + "\\r\\n" for row in rows))
    return "/data/_test.csv"

def _amounts(path, expected):
    got = revenue_by_product(path)
    assert got is not None and got is not ..., "Your function gives nothing back. Is the return missing?"
    assert isinstance(got, dict), f"A dictionary is expected. Yours is: {type(got).__name__}."
    assert set(got) == set(expected), f"The products must be {sorted(expected)}. Yours: {sorted(map(str, got))}."
    for name, amount in expected.items():
        assert isinstance(got[name], (int, float)), f"For {name}, a number is expected. Yours is: {got[name]!r}."
        assert abs(got[name] - amount) < 0.001, f"For {name}, {amount:.2f} is expected. Yours is {got[name]:.2f}."

def test_example():
    """The oak table: 1 234,50 + 980 = 2214.50."""
    _amounts("/data/ventes.csv", {"Table en chêne": 2214.5, "Lampe": 24, "Étagère; blanche": 39.5})

def test_three_spaces():
    """A normal space, or one that never cuts a line: the amount is the same."""
    _amounts(_file([["A", "05/01/2026", "1 234,50"], ["B", "05/01/2026", "1\\u00a0234,50"], ["C", "05/01/2026", "1\\u202f234\\u202f567,8"]]), {"A": 1234.5, "B": 1234.5, "C": 1234567.8})

def test_refund():
    """A refund has a minus sign, and lowers the sum."""
    _amounts(_file([["Lampe", "05/01/2026", "24,00"], ["Lampe", "07/01/2026", "-24,00"]]), {"Lampe": 0})

def test_without_the_sign():
    """Another tool exports the same table without the invisible sign."""
    _amounts(_file([["Lampe", "05/01/2026", "24,99"]], start=""), {"Lampe": 24.99})

def test_new_file():
    """Other sales, different at every test run."""
    r = _random.Random(SEED)
    rows, expected = [], {}
    for _ in range(20):
        name, cents = r.choice(["Lampe", "Table en chêne", "Boîte"]), r.randint(100, 500000)
        rows.append([name, "05/01/2026", f"{cents / 100:,.2f}".replace(",", r.choice([" ", "\\u00a0", "\\u202f"])).replace(".", ",")])
        expected[name] = expected.get(name, 0) + cents / 100
    _amounts(_file(rows), expected)`),
    wrong: [
      but(S.french, ['encoding="utf-8-sig"', 'encoding="utf-8"']),
      but(S.french, [', delimiter=";"', ""]),
      but(S.french, ['.replace("\u202f", "")', ""]),
      but(S.french, ['text.replace(",", ".")', 'text.replace(",", "")']),
      but(S.french, ['result.get(row["Produit"], 0) + amount', "amount"]),
      but(S.french, ["float(text", "int(float(text"], ['".")', '"."))']),
    ],
    hints: [
      "Print the first row with delimiter=\";\" and look at the names of the columns: is one of them still strange? This is the work of utf-8-sig.",
      "To read an amount: take the spaces away with .replace(\" \", \"\") for each of the three spaces, then replace the comma with a point, then use float.",
      "result[name] = result.get(name, 0) + amount adds to what the product already has.",
    ],
    docs: [["The invisible sign", "Some spreadsheets write the sign \\ufeff first, to say that the file is in UTF-8. It is called a BOM. utf-8-sig takes it away, and also reads a file without it."], ["Why a semicolon?", "In French, the comma is already in the numbers. So the spreadsheet needs another separator. Many other countries do the same."], ["Never guess in silence", "1,234 is 1.234 in a French file and 1234 in an English one. The file does not say which: ask where it comes from."]],
    takeaway: "Before you calculate with an export, print its first row. Separator, decimals and first column name are the three things to look at.",
    objectives: { test_three_spaces: "python.string-methods.write", test_refund: "python.data-validation.write" },
  }),
];
