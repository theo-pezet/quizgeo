// First steps with text and patterns: pieces, beginnings and ends, then one
// regular expression at a time. Before "Text and files", where one activity
// meets patterns and the next one builds a 153-line tool with them.
// Code is written with String.raw: a pattern keeps its backslashes.
import { but, tests } from "./web-steps.mjs";

const raw = String.raw;
// None is also what a pattern gives when it does not fit: say both causes.
const FOUND = raw`
def _found(got, expected, text):
    assert got is not None and got is not ..., f"For {text!r}, expected {expected!r}. Your function gives None: the pattern does not fit, or a return is missing."
    assert got == expected, f"For {text!r}, expected {expected!r}. Your function gives: {got!r}."
`;
const step = (e) => ({ version: 1, kind: "function", mobile: ["py-regex-1"], ...e });

const S = {
  line: raw`def clean_line(line):
    pieces = [piece.strip() for piece in line.split(";")]
    return "; ".join(pieces)


print(clean_line("  Oak lamp ;lighting;  24 "))
`,
  photos: raw`def photos(names):
    result = []
    for name in names:
        low = name.lower()
        if low.endswith((".jpg", ".png")) and not low.startswith("draft"):
            result.append(name)
    return result


print(photos(["lamp.jpg", "Shelf.PNG", "prices.csv", "draft-box.jpg"]))
`,
  first: raw`import re


def order_number(message):
    found = re.search(r"\d+", message)
    if found is None:
        return None
    return found.group()


print(order_number("Hello, where is order 1042?"))
print(order_number("Do you sell lamps?"))
`,
  exact: raw`import re


def is_order_code(text):
    return re.fullmatch(r"HP-\d{4}-\d{4}", text) is not None


print(is_order_code("HP-2026-0042"))
print(is_order_code("My code is HP-2026-0042"))
`,
  all: raw`import re


def prices(text):
    return [float(amount) for amount in re.findall(r"€(\d+\.?\d*)", text)]


print(prices("2 lamps at €24 and a box at €12.50"))
`,
  groups: raw`import re


def order_line(text):
    found = re.fullmatch(r"(\d+) x (.+)", text)
    if found is None:
        return None
    return int(found.group(1)), found.group(2)


print(order_line("3 x Oak lamp"))
print(order_line("Oak lamp"))
`,
  replace: raw`import re


def tidy(text):
    return re.sub(r"\s+", " ", text).strip()


def hide_digits(text):
    return re.sub(r"\d", "*", text)


print(tidy("  Two lamps,\n   please  "))
print(hide_digits("Call me: 06 12 34"))
`,
  greedy: raw`import re


def quoted_names(text):
    return re.findall(r'"([^"]+)"', text)


print(quoted_names('Please send "Oak lamp" and "Pine shelf" today.'))
`,
  numbers: raw`import re


def order_numbers(text):
    return re.findall(r"\bHP-\d{4}\b", text)


print(order_numbers("Orders HP-1042 and HP-1043, please."))
print(order_numbers("Parcel HP-10425 from SHP-1042 is here."))
`,
};
const GREEDY = but(S.greedy, [raw`"([^"]+)"`, '"(.+)"']);

const NUMBERS = but(S.numbers, [raw`\bHP-\d{4}\b`, raw`HP-\d{4}`]);

export const TEXT_STEPS = {
  id: "text-first-steps",
  title: "Text and patterns: first steps",
  summary: "Cut a line into clean pieces, then find, check, collect and replace with small patterns. One idea at a time, before the UTM cleaner.",
  recap: "On mobile: Working with text; Regex, dates and files. Here: you write the code, on the messages and lists of a small shop.",
  exercises: [
    step({
      id: "py9.text-pieces",
      title: "One line, three pieces",
      mobile: ["py-5"],
      concepts: ["string-methods", "lists"],
      goal: "Cut a text into pieces, clean each piece and put them together again.",
      instructions: [
        "Each line of a stock list has its values separated by semicolons: \"  Oak lamp ;lighting;  24 \". People typed them, so spaces are everywhere.",
        "Write clean_line(line): the same values in the same order, without spaces around them, separated by a semicolon and one space: \"Oak lamp; lighting; 24\".",
        "Keep the space inside a name, and keep an empty value at its place: \"Oak box;;12\" gives \"Oak box; ; 12\".",
      ],
      starter: raw`def clean_line(line):
    pieces = line.split(";")
    print(pieces)
    ...


print(clean_line("  Oak lamp ;lighting;  24 "))
`,
      solution: S.line,
      tests: tests(raw`
def test_example():
    """The line of the example becomes "Oak lamp; lighting; 24"."""
    _expect(clean_line("  Oak lamp ;lighting;  24 "), "Oak lamp; lighting; 24")

def test_empty_value():
    """An empty value keeps its place, so the price does not become the category."""
    _expect(clean_line("Oak box;;12"), "Oak box; ; 12")

def test_new_data():
    """Other lines, different at every test run."""
    r = _random.Random(SEED)
    values = [r.choice(["Pine", "Oak", "Harbor"]) + " " + r.choice(["table", "bench"]), r.choice(["storage", "tables"]), str(r.randint(5, 90)), r.choice(["new", "used"])]
    line = ";".join(" " * r.randint(0, 3) + v + " " * r.randint(1, 3) for v in values)
    _expect(clean_line(line), "; ".join(values))`),
      wrong: [
        but(S.line, ["piece.strip() for", "piece for"]),
        but(S.line, ["piece.strip() for", 'piece.replace(" ", "") for']),
        but(S.line, ['line.split(";")]', 'line.split(";") if piece.strip()]']),
        but(S.line, ['"; ".join', '";".join']),
      ],
      hints: [
        "line.split(\";\") gives a list of pieces. The spaces are still there: look at what print shows.",
        "strip() removes the spaces at both ends of one text, not of a list. Call it on each piece: [piece.strip() for piece in pieces].",
        "The separator comes first: \"; \".join(pieces) puts it between the pieces.",
      ],
      docs: [["text.split(\";\")", "Cuts the text at each semicolon and gives a list. Two semicolons in a row give an empty text."], ["text.strip()", "A new text without the spaces at its beginning and end. The spaces inside stay."], ["\"; \".join(pieces)", "One text from a list of texts, with \"; \" between them."]],
      takeaway: "split, strip, join: cut, clean, put together. Many text problems need nothing more.",
      skill: "python.string-methods.write",
    }),
    step({
      id: "py9.text-ends",
      title: "Which files are photos?",
      mobile: ["py-5", "py-6"],
      concepts: ["string-methods", "conditionals", "lists"],
      goal: "Look at the beginning and the end of a text, without being fooled by capital letters.",
      instructions: [
        "The supplier sends a folder of files. The shop wants its photos, but not the drafts.",
        "Write photos(names): the names that end with .jpg or .png, in the same order. Capital letters make no difference: Shelf.PNG is a photo.",
        "Leave out the names that start with draft, also with capital letters. A photo called oak-draft-table.jpg stays.",
        "Give back the names exactly as they were written.",
      ],
      starter: raw`def photos(names):
    result = []
    for name in names:
        ...
    return result


print(photos(["lamp.jpg", "Shelf.PNG", "prices.csv", "draft-box.jpg"]))
`,
      solution: S.photos,
      tests: tests(raw`
def test_example():
    """lamp.jpg and Shelf.PNG are kept, as they were written."""
    _first_difference(photos(["lamp.jpg", "Shelf.PNG", "prices.csv", "draft-box.jpg"]), ["lamp.jpg", "Shelf.PNG"], "Photo")

def test_ends():
    """The end of the name decides: jpg-prices.csv and photo.jpg.zip are not photos."""
    _first_difference(photos(["jpg-prices.csv", "photo.jpg.zip", "table.JPG", "mypng"]), ["table.JPG"], "Photo")

def test_drafts():
    """Drafts are left out, also DRAFT. A name with draft in its middle stays."""
    _first_difference(photos(["DRAFT.png", "Draft-2.jpg", "oak-draft-table.jpg"]), ["oak-draft-table.jpg"], "Photo")

def test_new_data():
    """Another folder, different at every test run."""
    r = _random.Random(SEED)
    names = [r.choice(["", "", "draft-", "Draft_"]) + r.choice(["lamp", "Bench", "BOX"]) + str(i) + r.choice([".jpg", ".PNG", ".Jpg", ".csv", ".pdf"]) for i in range(12)]
    expected = [n for n in names if n.lower()[-4:] in (".jpg", ".png") and n.lower()[:5] != "draft"]
    _first_difference(photos(names), expected, "Photo")`),
      wrong: [
        but(S.photos, ["low = name.lower()", "low = name"]),
        but(S.photos, ['low.endswith((".jpg", ".png"))', '(".jpg" in low or ".png" in low)']),
        but(S.photos, ['not low.startswith("draft")', '"draft" not in low']),
        but(S.photos, ["result.append(name)", "result.append(low)"]),
        but(S.photos, ['(".jpg", ".png")', '".jpg"']),
      ],
      hints: [
        "Make a copy in small letters to compare: low = name.lower(). Keep name for the result.",
        "low.endswith((\".jpg\", \".png\")) is True for either end. Note the double parentheses.",
        "Add and not low.startswith(\"draft\") to the condition, then result.append(name).",
      ],
      docs: [["startswith, endswith", "\"lamp.jpg\".endswith(\".jpg\") is True. With several choices, put them between parentheses: endswith((\".jpg\", \".png\"))."], ["text.lower()", "A copy in small letters. The text itself does not change."], ["\"a\" in text", "True if a is anywhere in the text: beginning, middle or end."]],
      takeaway: "Compare a copy in small letters, and keep the original for the answer.",
      skill: "python.string-methods.write",
    }),
    step({
      id: "py9.text-search",
      title: "The number in the message",
      concepts: ["regular-expressions", "conditionals"],
      goal: "Find the first number of a text with a pattern, and say so when there is none.",
      instructions: [
        "Customers write what they want: “Hello, where is order 1042?” The number can be anywhere and have any length, so split is of no use.",
        "Write order_number(message): the first number of the message, as text: \"1042\".",
        "If the message has no number, give back None.",
      ],
      starter: raw`import re


def order_number(message):
    found = re.search(r"\d", message)
    return found.group()


print(order_number("Hello, where is order 1042?"))
`,
      solution: S.first,
      tests: tests(FOUND + raw`
def test_example():
    """The number of the message, complete: 1042."""
    message = "Hello, where is order 1042?"
    _found(order_number(message), "1042", message)

def test_lengths():
    """Short and long numbers, at the beginning and at the end. Zeros in front stay."""
    for message, number in [("7", "7"), ("120345 has not arrived", "120345"), ("My order: 0089", "0089")]:
        _found(order_number(message), number, message)

def test_first_one():
    """With two numbers, the first is given."""
    message = "Order 88, please, before 12 May"
    _found(order_number(message), "88", message)

def test_no_number():
    """Without a number, the answer is None and nothing stops."""
    for message in ["Do you sell lamps?", ""]:
        got = order_number(message)
        assert got is None, f"Expected None, your function gives {got!r}."

def test_new_data():
    """Other messages, different at every test run."""
    r = _random.Random(SEED)
    number = str(r.randint(10, 999999))
    message = r.choice(["Order ", "Where is ", "Hi! n°"]) + number + r.choice(["?", ", thank you", " (2 lamps)"])
    _found(order_number(message), number, message)`),
      wrong: [
        but(S.first, [raw`r"\d+"`, raw`r"\d"`]),
        but(S.first, ["    if found is None:\n        return None\n", ""]),
        but(S.first, ["re.search", "re.match"]),
        but(S.first, [raw`r"\d+"`, raw`r"\d{4}"`]),
        but(S.first, ["return found.group()", "return int(found.group())"]),
      ],
      hints: [
        "Run the starter: it finds one digit only. \\d means one digit, and \\d+ means one digit or more.",
        "re.search gives None when nothing is found, and None has no group(). Look at found before you use it.",
        "if found is None: return None, and after it return found.group().",
      ],
      docs: [["A pattern", "A small text that describes other texts. \\d is any digit, and + means one or more of what is just before."], ["re.search(pattern, text)", "Looks for the first place where the pattern fits. Gives an object, or None. found.group() is the text it found."], ["r\"\\d+\"", "The r before the quotes keeps the backslash as it is. Always write it for a pattern."]],
      takeaway: "Say what you look for, not where it is: \\d+ finds a number anywhere.",
      skill: "python.regular-expressions.write",
    }),
    step({
      id: "py9.text-shape",
      title: "The right shape, or not",
      concepts: ["regular-expressions", "data-validation"],
      goal: "Check that a whole text has exactly the expected shape.",
      instructions: [
        "Every order of the shop has a code like HP-2026-0042: the letters HP, a dash, four digits, a dash, four digits.",
        "Write is_order_code(text): True if the text is exactly such a code, and False otherwise.",
        "Nothing may come before or after the code, and small letters are refused.",
      ],
      starter: raw`import re


def is_order_code(text):
    return re.search(r"HP-\d+", text) is not None


print(is_order_code("HP-2026-0042"))
print(is_order_code("My code is HP-2026-0042"))   # False is expected
`,
      solution: S.exact,
      tests: tests(raw`
def _check(text, expected):
    got = is_order_code(text)
    assert got is not None and got is not ..., "Your function gives nothing back. Is the return missing?"
    assert got is expected, f"For {text!r}, expected {expected}. Your function gives: {got!r}."

def test_good_codes():
    """HP-2026-0042 and HP-1999-9999 are codes."""
    _check("HP-2026-0042", True)
    _check("HP-1999-9999", True)

def test_only_the_code():
    """A code inside a sentence, or with a space after it, is refused."""
    for text in ["My code is HP-2026-0042", "HP-2026-0042 ", "HP-2026-0042-B", ""]:
        _check(text, False)

def test_digits_counted():
    """Three or five digits are refused, and so are letters."""
    for text in ["HP-2026-042", "HP-2026-00421", "HP-26-0042", "HP-2026-O042", "HP20260042", "hp-2026-0042"]:
        _check(text, False)

def test_new_data():
    """Other codes, different at every test run."""
    r = _random.Random(SEED)
    year, number = str(r.randint(1000, 9999)), str(r.randint(1000, 9999))
    _check(f"HP-{year}-{number}", True)
    _check(f"HP-{year}-{number[:r.randint(1, 3)]}", False)
    _check(f"{r.choice('ABX')}HP-{year}-{number}", False)`),
      wrong: [
        but(S.exact, ["re.fullmatch", "re.search"]),
        but(S.exact, ["re.fullmatch", "re.match"]),
        but(S.exact, [raw`\d{4}-\d{4}`, raw`\d+-\d+`]),
        but(S.exact, [", text) is", ", text.upper()) is"]),
        but(S.exact, [raw`\d{4}-\d{4}`, ".{4}-.{4}"]),
        but(S.exact, [" is not None", ""]),
      ],
      hints: [
        "re.search is happy with a part of the text. re.fullmatch wants the whole text to fit the pattern.",
        "\\d{4} means exactly four digits. The letters and the dashes are written as they are.",
        "re.fullmatch(r\"HP-\\d{4}-\\d{4}\", text) is not None gives True or False.",
      ],
      docs: [["re.fullmatch(pattern, text)", "Gives an object only if the whole text fits the pattern, from its first to its last character."], ["{4}", "Exactly four of what is just before. {2,5} means two to five."], ["is not None", "Turns “found or not” into True or False."]],
      takeaway: "To find, search. To check a value, fullmatch: nothing may be left over.",
      skill: "python.regular-expressions.write",
      objectives: { test_digits_counted: "python.data-validation.write" },
    }),
    step({
      id: "py9.text-findall",
      title: "Every price in the text",
      concepts: ["regular-expressions", "lists", "variables-and-types"],
      goal: "Collect all the values that follow a sign, and turn them into numbers.",
      instructions: [
        "An email from the supplier says: “2 lamps at €24 and a box at €12.50”. You need the prices, not the other numbers.",
        "Write prices(text): a list of numbers, in the order of the text: [24.0, 12.5]. A price starts with €. It can have a point and cents.",
        "Without any price, the list is empty.",
      ],
      starter: raw`import re


def prices(text):
    found = re.findall(r"€\d+", text)
    print(found)
    ...


print(prices("2 lamps at €24 and a box at €12.50"))
`,
      solution: S.all,
      tests: tests(raw`
def test_example():
    """The two prices of the example, as numbers."""
    _first_difference(prices("2 lamps at €24 and a box at €12.50"), [24.0, 12.5], "Price")

def test_only_prices():
    """Numbers without € are not prices."""
    _first_difference(prices("Order 1042 of 12 May: €9.90 for 3 lanterns"), [9.9], "Price")

def test_end_of_sentence():
    """A price can be followed by a point, a comma or a parenthesis."""
    _first_difference(prices("It was €38, now €30 (or €27.5). The box is €8."), [38.0, 30.0, 27.5, 8.0], "Price")

def test_nothing():
    """Without a price: an empty list."""
    _first_difference(prices("Free, or 5 euros"), [], "Price")

def test_new_data():
    """Another email, different at every test run."""
    r = _random.Random(SEED)
    amounts = [r.choice([float(r.randint(2, 400)), r.randint(200, 9999) / 100]) for _ in range(r.randint(3, 6))]
    text = " and ".join(f"{r.randint(1, 9)} for €{a:g}" for a in amounts)
    _first_difference(prices(text), amounts, "Price")`),
      wrong: [
        but(S.all, [raw`€(\d+\.?\d*)`, raw`€(\d+)`]),
        but(S.all, [raw`€(\d+\.?\d*)`, raw`(\d+\.?\d*)`]),
        but(S.all, [raw`€(\d+\.?\d*)`, raw`€(\d+\.\d+)`]),
        but(S.all, ["[float(amount) for amount in re.findall(", "re.findall("], ['", text)]', '", text)']),
        but(S.all, ["float(amount)", "int(float(amount))"]),
      ],
      hints: [
        "findall gives a list with every place where the pattern fits. With parentheses in the pattern, it gives only the part between them: €(\\d+).",
        "The cents may be missing: \\.?\\d* means a point or not, then as many digits as there are, even none. The point needs a backslash.",
        "The results are texts. Make the list with [float(amount) for amount in re.findall(r\"€(\\d+\\.?\\d*)\", text)].",
      ],
      docs: [["re.findall(pattern, text)", "A list of all the texts that fit, or an empty list. It never gives None."], ["( )", "A group: the part you want to keep. The rest of the pattern must still be there."], ["? and *", "? means zero or one of what is before. * means zero or more. + means one or more."], ["\\.", "A real point. Alone, a point in a pattern means any character."]],
      takeaway: "Put what surrounds the value in the pattern, and the value itself between parentheses.",
      skill: "python.regular-expressions.write",
    }),
    step({
      id: "py9.text-groups",
      title: "How many, and of what?",
      concepts: ["regular-expressions", "variables-and-types"],
      goal: "Take several parts out of one text, each with its own type.",
      instructions: [
        "The delivery note has lines like \"3 x Oak lamp\": a number, a space, the letter x, a space, then the name.",
        "Write order_line(text): a pair (3, \"Oak lamp\"), with the number as an int.",
        "If the line does not have this shape, give back None. A name can contain spaces, digits and even an x: \"2 x Box 40 x 60\".",
      ],
      starter: raw`import re


def order_line(text):
    found = re.fullmatch(r"\d+ x .+", text)
    print(found)
    ...


print(order_line("3 x Oak lamp"))
`,
      solution: S.groups,
      tests: tests(FOUND + raw`
def test_example():
    """3 x Oak lamp gives (3, 'Oak lamp')."""
    _found(order_line("3 x Oak lamp"), (3, "Oak lamp"), "3 x Oak lamp")

def test_types():
    """The quantity is an int, ready for a calculation."""
    got = order_line("12 x Paper lantern")
    assert got is not None, "For '12 x Paper lantern', your function gives None: the pattern does not fit, or a return is missing."
    assert isinstance(got[0], int), f"The quantity must be an int. Yours is: {type(got[0]).__name__}."
    assert got == (12, "Paper lantern"), f"Expected: (12, 'Paper lantern'). Your function gives: {got!r}."

def test_x_in_the_name():
    """Only the first x separates: 2 x Box 40 x 60."""
    _found(order_line("2 x Box 40 x 60"), (2, "Box 40 x 60"), "2 x Box 40 x 60")

def test_other_shapes():
    """A line without a number, without a name or with something before is refused with None."""
    for text in ["Oak lamp", "3 x ", "three x Oak lamp", "Note: 3 x Oak lamp", ""]:
        got = order_line(text)
        assert got is None, f"For {text!r}, expected None. Your function gives: {got!r}."

def test_new_data():
    """Other lines, different at every test run."""
    r = _random.Random(SEED)
    quantity, name = r.randint(1, 250), r.choice(["Harbor", "Pine", "Oak"]) + " " + r.choice(["table", "box", "bench"]) + " " + str(r.randint(1, 99))
    _found(order_line(f"{quantity} x {name}"), (quantity, name), f"{quantity} x {name}")`),
      wrong: [
        but(S.groups, ["int(found.group(1))", "found.group(1)"]),
        but(S.groups, ["re.fullmatch", "re.search"]),
        but(S.groups, [raw`(\d+) x (.+)`, raw`(\d+) x (\w+)`]),
        but(S.groups, [raw`(\d+) x (.+)`, raw`(\d+) x ([^x]+)`]),
        but(S.groups, ["    if found is None:\n        return None\n", ""]),
        but(S.groups, [raw`(\d+) x`, raw`(\d) x`]),
      ],
      hints: [
        "Put parentheses around the two parts you want: (\\d+) x (.+).",
        "found.group(1) is the first part and found.group(2) the second. They are texts: int(…) makes a number.",
        "Before that, if found is None: return None.",
      ],
      docs: [["group(1), group(2)", "The texts found by the first and the second parentheses. group() alone is everything."], [".+", "One character or more, whatever they are. A point means any character except the end of a line."], ["A pair", "return 3, \"Oak lamp\" gives back two values together: (3, \"Oak lamp\")."]],
      takeaway: "One pattern can check a line and cut it at the same time.",
      skill: "python.regular-expressions.write",
    }),
    step({
      id: "py9.text-replace",
      title: "Tidy up, and hide",
      concepts: ["regular-expressions", "string-methods"],
      goal: "Replace everything that fits a pattern.",
      instructions: [
        "The shop shows customers' messages on its site. First they must be tidy, and no phone number may be read.",
        "Write tidy(text): every run of spaces, tabs and ends of lines becomes one space, and nothing stays at the two ends.",
        "Write hide_digits(text): each digit becomes a star. \"06 12 34\" gives \"** ** **\", with as many stars as digits.",
      ],
      starter: raw`import re


def tidy(text):
    return text.replace("  ", " ")


def hide_digits(text):
    ...


print(tidy("  Two lamps,\n   please  "))
print(hide_digits("Call me: 06 12 34"))
`,
      solution: S.replace,
      tests: tests(raw`
def test_tidy():
    """Spaces, tabs and ends of lines become one space."""
    _expect(tidy("  Two lamps,\n   please  "), "Two lamps, please")
    _expect(tidy("a\t\tb\n\n\nc      d"), "a b c d")

def test_tidy_changes_nothing_else():
    """A tidy text stays as it is, and an empty one stays empty."""
    _expect(tidy("Oak lamp, please"), "Oak lamp, please")
    _expect(tidy("   "), "")

def test_hide():
    """One star for each digit. The spaces between them stay."""
    _expect(hide_digits("Call me: 06 12 34"), "Call me: ** ** **")

def test_new_data():
    """Other messages, different at every test run."""
    r = _random.Random(SEED)
    words = [r.choice(["lamp", "box", "please", "thanks", "table"]) for _ in range(6)]
    _expect(tidy(r.choice(["", " ", "\n"]) + "".join(w + r.choice([" ", "    ", "\t", " \n "]) for w in words)), " ".join(words))
    number = "".join(r.choice("0123456789") for _ in range(r.randint(3, 11)))
    _expect(hide_digits("tel " + number + "."), "tel " + "*" * len(number) + ".")`),
      wrong: [
        but(S.replace, [raw`re.sub(r"\s+", " ", text).strip()`, 'text.replace("  ", " ").strip()']),
        but(S.replace, [raw`r"\s+"`, '" +"']),
        but(S.replace, [", text).strip()", ", text)"]),
        but(S.replace, [raw`re.sub(r"\d", "*", text)`, raw`re.sub(r"\d+", "*", text)`]),
        but(S.replace, [raw`r"\s+", " "`, raw`r"\s+", ""`]),
      ],
      hints: [
        "replace(\"  \", \" \") turns two spaces into one, but five spaces become three. A pattern takes the whole run at once: \\s+.",
        "re.sub(pattern, new, text) gives a new text where everything that fits is replaced. Add .strip() for the two ends.",
        "For the stars, replace each digit alone: \\d without the +. With +, a whole number would give one star.",
      ],
      docs: [["re.sub(pattern, new, text)", "Replaces every part that fits. The original text does not change: use what it gives back."], ["\\s", "A space, a tab or the end of a line. \\s+ is a run of them."]],
      takeaway: "With +, a run is replaced once. Without it, each character is replaced.",
      skill: "python.regular-expressions.write",
      objectives: { test_tidy_changes_nothing_else: "python.string-methods.write" },
    }),
    step({
      id: "py9.text-greedy",
      kind: "debug",
      title: "Repair: the pattern that takes too much",
      concepts: ["regular-expressions", "reviewing-generated-code"],
      goal: "Understand why a pattern goes too far, and stop it at the right place.",
      instructions: [
        "An assistant wrote quoted_names(text), which must give the names written between double quotes. It worked on the only message that was tried: 'One \"Oak lamp\", please.'",
        "Run it on the message below. Two names are expected: ['Oak lamp', 'Pine shelf']. Look at what comes out.",
        "Repair the pattern. The function must work with any number of names, and a name can hold spaces, digits and dashes.",
      ],
      starter: GREEDY,
      solution: S.greedy,
      tests: tests(raw`
def test_one_name():
    """One name still works."""
    _first_difference(quoted_names('One "Oak lamp", please.'), ["Oak lamp"], "Name")

def test_two_names():
    """Two names in one message give two texts."""
    _first_difference(quoted_names('Please send "Oak lamp" and "Pine shelf" today.'), ["Oak lamp", "Pine shelf"], "Name")

def test_any_name():
    """Names with digits, dashes and accents are complete."""
    _first_difference(quoted_names('"Box 40-60", then "Café table"'), ["Box 40-60", "Café table"], "Name")

def test_no_name():
    """Without quotes: an empty list."""
    _first_difference(quoted_names("Nothing today, thank you."), [], "Name")

def test_new_data():
    """Other messages, different at every test run."""
    r = _random.Random(SEED)
    names = [r.choice(["Oak", "Pine", "Harbor"]) + " " + r.choice(["lamp", "table", "box"]) + " " + str(r.randint(1, 99)) for _ in range(r.randint(3, 5))]
    _first_difference(quoted_names("Send " + r.choice([" and ", ", "]).join(f'"{n}"' for n in names) + "!"), names, "Name")`),
      wrong: [
        GREEDY,
        but(S.greedy, [raw`"([^"]+)"`, raw`"(\w+)"`]),
        but(S.greedy, [raw`"([^"]+)"`, raw`"([a-zA-Z ]+)"`]),
        but(S.greedy, [raw`"([^"]+)"`, raw`"(.)"`]),
        but(S.greedy, [raw`re.findall(r'"([^"]+)"', text)`, raw`re.findall(r'"([^"]+)"', text)[:2]`]),
      ],
      hints: [
        "Read the wrong result slowly: it starts at the first quote of the message and ends at the last one.",
        ".+ takes as many characters as it can, and a quote is a character too. Say instead what a name cannot contain.",
        "[^\"]+ means one or more characters that are not a quote. Put it between the parentheses.",
      ],
      docs: [["Greedy", "+ and * take as much as they can. \"(.+)\" goes to the last quote of the text."], ["[^\"]", "Between square brackets: one character of a list. With ^ first: one character that is not in the list."], ["+?", "Another way: .+? takes as little as it can."]],
      takeaway: "Try a pattern on a text where it can find two things. One example hides this mistake.",
      skill: "python.regular-expressions.debug",
    }),
    step({
      id: "py9.text-inside",
      kind: "debug",
      title: "Repair: the number found inside another one",
      concepts: ["regular-expressions", "reviewing-generated-code"],
      goal: "Find a code only when it stands alone, not when it is a piece of something longer.",
      instructions: [
        "An order number at Harbor & Pine is HP- and exactly four digits. order_numbers(text) must give those found in a message, in the order of the text.",
        "Run it. The second message has no order number: HP-10425 is a parcel, and SHP-1042 is the code of a supplier. Yet two orders come out, and the team opened the file of a customer who had written nothing.",
        "Repair the pattern. A number followed by a comma, a full stop or a closing parenthesis still counts, and a number written twice is given twice.",
      ],
      starter: NUMBERS,
      solution: S.numbers,
      tests: tests(raw`
def test_simple():
    """Numbers between spaces are found, in order."""
    _first_difference(order_numbers("Orders HP-1042 and HP-1043 today"), ["HP-1042", "HP-1043"], "Number")

def test_longer():
    """Five digits: it is a parcel, not an order."""
    _first_difference(order_numbers("Parcel HP-10425 is here"), [], "Number")

def test_before():
    """SHP-1042 is another code."""
    _first_difference(order_numbers("From SHP-1042 to you"), [], "Number")

def test_signs():
    """A comma, a full stop or parentheses around a number change nothing."""
    _first_difference(order_numbers("HP-1042, HP-1043 (and HP-1044). Not HP-1045?"), ["HP-1042", "HP-1043", "HP-1044", "HP-1045"], "Number")

def test_twice():
    """Written twice, given twice."""
    _first_difference(order_numbers("HP-1042 or HP-1042"), ["HP-1042", "HP-1042"], "Number")

def test_new_data():
    """Other messages, different at every test run."""
    r = _random.Random(SEED)
    words, want = [], []
    for _ in range(12):
        n = r.randint(1000, 9999)
        kind = r.choice(["order", "order", "parcel", "supplier", "short"])
        words.append({"order": f"HP-{n}", "parcel": f"HP-{n}{r.randint(0, 9)}", "supplier": f"SHP-{n}", "short": f"HP-{n // 10}"}[kind] + r.choice(["", ",", "."]))
        if kind == "order":
            want.append(f"HP-{n}")
    _first_difference(order_numbers(" ".join(words)), want, "Number")`),
      wrong: [
        NUMBERS,
        but(S.numbers, [raw`\bHP-\d{4}\b`, raw`\bHP-\d{4}`]),
        but(S.numbers, [raw`\bHP-\d{4}\b`, raw`HP-\d{4}\b`]),
        but(S.numbers, [raw`\bHP-\d{4}\b`, raw`\bHP-\d+\b`]),
        but(S.numbers, [raw`re.findall(r"\bHP-\d{4}\b", text)`, raw`[w for w in text.split() if re.fullmatch(r"HP-\d{4}", w)]`]),
        but(S.numbers, [raw`re.findall(r"\bHP-\d{4}\b", text)`, raw`sorted(set(re.findall(r"\bHP-\d{4}\b", text)))`]),
      ],
      hints: [
        "The pattern describes the number, but says nothing of what comes before and after it. A piece of a longer code fits as well.",
        "\\b means the edge of a word: the place between a letter or a digit and anything else. It takes no character.",
        "Put one \\b before HP and one after the four digits, and keep the r before the quotes.",
      ],
      docs: [["\\b", "The edge of a word. Without the r before the quotes, Python reads \\b as something else, and nothing is found."], ["{4}", "Exactly four times. But the text may go on after them: say what must follow."]],
      takeaway: "To check a pattern, look for what it should refuse: a longer code, another prefix, one digit less.",
      skill: "python.regular-expressions.debug",
    }),
    {
      id: "py9.text-choice",
      version: 1,
      kind: "questions",
      mobile: ["py-regex-1", "py-6"],
      title: "What does this pattern find?",
      concepts: ["regular-expressions", "string-methods"],
      goal: "Read a pattern before you trust it, and know when you do not need one.",
      instructions: ["Read each line of code, say what it gives in your head, then answer."],
      code: raw`import re

A = re.findall(r"\d+", "Room 12, floor 3")
B = re.search(r"\d+", "No number here")
C = re.fullmatch(r"\d{5}", "750011")
D = re.findall(r"lamp.jpg", "lamp.jpg lamp-jpg")
E = "Oak lamp".endswith("lamp")`,
      questions: [
        { id: "q_all", prompt: "What is A?", options: ["[12, 3]", "['12', '3']", "'12'", "['1', '2', '3']"], answer: 1, explain: "findall gives a list of texts, and \\d+ takes each run of digits whole. To calculate, use int on each one.", skill: "python.regular-expressions.read" },
        { id: "q_none", prompt: "The next line of the program is B.group(). What happens?", options: ["It gives an empty text", "It gives 0", "It gives the whole sentence, because nothing was cut", "The program stops: B is None"], answer: 3, explain: "search found nothing, so B is None, and None has no group(). Check it first.", skill: "python.regular-expressions.read" },
        { id: "q_full", prompt: "Does C accept 750011 as a code of five digits?", options: ["No: the whole text must fit, and one digit is left", "Yes: it starts with five digits", "Yes: five digits are somewhere in it, and that is enough", "No: {5} counts letters only"], answer: 0, explain: "fullmatch wants nothing left over. search would accept it, because it only needs a part.", skill: "python.regular-expressions.read" },
        { id: "q_point", prompt: "Why does D hold two texts?", options: ["findall always gives one more result than there are files", "The dash is a special sign", "The point means any character, so it fits the dash too", "The second file has the same name"], answer: 2, explain: "To look for a real point, write \\. in the pattern: lamp\\.jpg finds only the first.", skill: "python.regular-expressions.read" },
        { id: "q_need", prompt: "You must keep the names that end with “lamp”. What is the best choice?", options: ["A pattern, because it is more precise", "endswith, as in E: it says what it does", "findall, then count the results", "split at every letter p"], answer: 1, explain: "When a method of the text does the job, use it. A pattern is for a shape that no method describes.", skill: "python.string-methods.write" },
      ],
      hints: ["findall gives a list; search and fullmatch give an object or None.", "A point, + and ? have a special meaning in a pattern.", "Ask first: is there already a method that says this?"],
      docs: [["Which tool?", "Fixed beginning or end: startswith, endswith. A separator: split. A shape, such as “four digits”: a pattern."]],
      takeaway: "Read a pattern character by character, and prefer the simplest tool that says what you mean.",
    },
    {
      id: "py9.text-kept",
      version: 1,
      kind: "questions",
      mobile: ["py-regex-1", "py-6"],
      title: "What is left of these lines?",
      concepts: ["regular-expressions", "string-methods"],
      goal: "Predict what a pattern keeps, cuts or forgets in a list of orders.",
      instructions: ["Read the four lines of the list, then each line of code. Write your answer on paper before you look at the choices."],
      code: raw`import re

lines = ["HP-1042 lamp 24.00",
         "HP-1043 box 12",
         "hp-1044 shelf 35.50",
         "Total 71.50"]

A = [x for x in lines if re.search(r"HP-\d+", x)]
B = [re.findall(r"\d+\.\d\d", x) for x in lines]
C = re.search(r"(\w+) (\d+\.\d\d)", lines[0]).groups()
D = re.sub(r"\d", "#", lines[1])
E = re.search(r"shelf (\d+)", lines[2]).group(1)`,
      questions: [
        { id: "q_kept", prompt: "How many lines are in A?", options: ["Four: search only needs one digit", "Three: the ones with an order", "Two: the ones with HP in capitals", "One: search stops at the first line"], answer: 2, explain: "A pattern makes a difference between hp and HP. To accept both, write re.search(…, x, re.IGNORECASE), or x.upper().", skill: "python.regular-expressions.read" },
        { id: "q_missing", prompt: "What is B[1], for the box at 12?", options: ["[], an empty list", "['12'], the price", "None, as nothing was found", "['1043', '12']"], answer: 0, explain: "The pattern wants a point and two digits. findall says “nothing” with an empty list: a price written another way is lost without a word.", skill: "python.regular-expressions.read" },
        { id: "q_pieces", prompt: "What is C?", options: ["'lamp 24.00'", "('HP-1042', '24.00')", "('lamp', 24.0)", "('lamp', '24.00')"], answer: 3, explain: "Each pair of parentheses gives one text. The first one takes the word just before the space and the price.", skill: "python.regular-expressions.read" },
        { id: "q_hide", prompt: "What is D?", options: ["'HP-# box #'", "'HP-#### box ##'", "'HP- box '", "'##-#### ### ##'"], answer: 1, explain: "\\d is one digit, so each digit is replaced by one #. With \\d+, the whole number would become a single #.", skill: "python.regular-expressions.read" },
        { id: "q_cut", prompt: "The shelf costs €35.50, and E is '35'. What happened?", options: ["group(1) rounds the number down", "search reads two characters at most", "The digits stop at the point, and nothing says so", "The text of the line is damaged"], answer: 2, explain: "\\d+ takes digits, and a point is not one. A pattern that takes half of a price gives no error: compare the total with another source.", skill: "python.regular-expressions.read" },
      ],
      hints: ["A capital letter and a small one are two different characters.", "findall never gives None: it gives a list, sometimes empty.", "For each pattern, put your finger on the text and move it one character at a time."],
      docs: [["re.IGNORECASE", "A third argument: re.search(pattern, text, re.IGNORECASE) accepts capital and small letters."], ["\\w", "A letter, a digit or _. A dash is not one: \\w+ stops at it."]],
      takeaway: "A pattern never says what it left out. Count the lines before and after.",
    },
  ],
};
