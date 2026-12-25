// The very first lines, for someone who has never written code: one idea at a
// time, placed at the start of Module 0. Before them, the first exercise was a
// percentage formula and the third one a function. They all count as proof of
// "a program that prints its result" only: too small to prove loops or
// conditions.

const KIT = `
def _lines():
    return [x.rstrip() for x in OUTPUT.strip().splitlines()]

def _shown():
    return "nothing" if not _lines() else " / ".join(_lines())
`;
const tests = (body) => KIT.trimStart() + "\n" + body.trim() + "\n";
const PROGRAM = "python.python-programs.write";

const item = (e) => ({ version: 1, kind: "guided", mobile: ["py-start-1"], skill: PROGRAM, ...e, tests: tests(e.tests) });

export const FIRST_LINES = [
  item({
    id: "py0.first-print",
    title: "Your first line",
    concepts: ["python-programs"],
    goal: "Make the computer show a text.",
    instructions: [
      "You have never written code? Start here. A program is a list of instructions. The computer does them for you.",
      "print shows a text on the screen. The text goes between quotes. Press Run: Hello appears in the Console.",
      "In Code, change the text between the quotes. The program must show: Harbor & Pine is open",
      "Run it again, then press Check my answer: it says if your program does what was asked.",
    ],
    starter: `print("Hello")\n`,
    solution: `print("Harbor & Pine is open")\n`,
    tests: `
def test_text():
    """The program shows: Harbor & Pine is open."""
    assert "Harbor & Pine is open" in OUTPUT, f"The program shows: {_shown()}. Check every letter, the & and the spaces."

def test_only_this():
    """It shows this line, and nothing else."""
    assert _lines() == ["Harbor & Pine is open"], f"One line is expected. The program shows: {_shown()}."
`,
    wrong: [`print("Harbor and Pine is open")\n`, `print("Hello")\nprint("Harbor & Pine is open")\n`],
    hints: ["Keep print, the parentheses and the two quotes. Change only what is between the quotes.", "Write the capital letters H and P, and the sign & with a space on each side.", 'print("Harbor & Pine is open")'],
    docs: [["print(…)", "Shows what is between the parentheses."], ["Quotes", 'A text starts and ends with a quote: "like this".']],
    takeaway: "You have written a program. The quotes say where a text starts and ends.",
  }),
  item({
    id: "py0.first-order",
    title: "From top to bottom",
    concepts: ["python-programs"],
    goal: "Put three lines in the right order.",
    instructions: ["Python does the first line, then the second, then the third. It never guesses the order you wanted.", "This program tells the story of a parcel, but in the wrong order. Move the lines: the order is received, then packed, then sent."],
    starter: `print("Order sent")\nprint("Order received")\nprint("Order packed")\n`,
    solution: `print("Order received")\nprint("Order packed")\nprint("Order sent")\n`,
    tests: `
def test_first():
    """The first line shown is: Order received."""
    assert _lines() and _lines()[0] == "Order received", f"The program shows: {_shown()}. What happens first?"

def test_story():
    """Received, then packed, then sent."""
    assert _lines() == ["Order received", "Order packed", "Order sent"], f"The program shows: {_shown()}."
`,
    wrong: [`print("Order received")\nprint("Order sent")\nprint("Order packed")\n`],
    hints: ["Read the program from top to bottom: each line shows one step.", "Order sent is the last step: its line goes to the bottom.", 'print("Order received"), then print("Order packed"), then print("Order sent")'],
    docs: [["One instruction, one line", "Python reads the lines from top to bottom."]],
    takeaway: "Order matters: a line can only use what the lines above have done.",
  }),
  item({
    id: "py0.first-name",
    title: "Give a number a name",
    mobile: ["py-start-1", "py-start-2"],
    concepts: ["variables-and-types", "arithmetic-operators"],
    goal: "Store a result in a variable, and show it.",
    instructions: [
      "price = 24 keeps the number 24 under the name price. A name that keeps a value is called a variable.",
      "Python can calculate: + adds, - takes away, * multiplies, / divides.",
      "A customer buys 3 lamps at €24. Replace the 0: total must be the price multiplied by the quantity. Use the names, not the numbers.",
    ],
    starter: `price = 24\nquantity = 3\n\ntotal = 0\n\nprint(total)\n`,
    solution: `price = 24\nquantity = 3\n\ntotal = price * quantity\n\nprint(total)\n`,
    tests: `
def test_total():
    """total is the price of the 3 lamps: 72."""
    assert "total" in globals(), "Keep the name total."
    assert total == 72, f"total should be 72; it is {total}."

def test_shown():
    """The program shows 72."""
    assert _lines()[-1:] == ["72"], f"The program shows: {_shown()}. Keep print(total) at the end."
`,
    wrong: [`price = 24\nquantity = 3\ntotal = price + quantity\nprint(total)\n`],
    hints: ["Which sign multiplies? Look in the instructions.", "total = one name, the sign *, the other name.", "total = price * quantity"],
    docs: [["name = value", "Calculates what is on the right, then keeps it under the name on the left."], ["*", "Multiplies."]],
    takeaway: "With names, you change the price in one place and the total follows, as in a spreadsheet.",
  }),
  item({
    id: "py0.first-quotes",
    kind: "debug",
    title: "With or without quotes",
    mobile: ["py-start-1", "py-start-2"],
    concepts: ["variables-and-types"],
    goal: "Show what is inside a variable, not its name.",
    instructions: ["This program should show the name of the shop, then the number of lamps left: Harbor & Pine, then 12.", 'Run it: it shows the words shop and stock. With quotes, "stock" is just a text. Without quotes, stock is the variable, and Python shows what is inside.', "Repair the last two lines."],
    starter: `shop = "Harbor & Pine"\nstock = 12\n\nprint("shop")\nprint("stock")\n`,
    solution: `shop = "Harbor & Pine"\nstock = 12\n\nprint(shop)\nprint(stock)\n`,
    tests: `
def test_shop():
    """The first line shown is the name of the shop."""
    assert _lines()[:1] == ["Harbor & Pine"], f"The program shows: {_shown()}."

def test_stock():
    """The second line shown is the stock: 12."""
    assert _lines()[1:] == ["12"], f"The program shows: {_shown()}."
`,
    wrong: [`shop = "Harbor & Pine"\nstock = 12\nprint(shop)\nprint("stock")\n`],
    hints: ["Compare the two first lines with the two last ones: where are the quotes?", 'print("shop") shows the word shop. Take the quotes away.', "print(shop), then print(stock)"],
    docs: [['"stock"', "A text of five letters."], ["stock", "The variable: Python looks for its value."]],
    takeaway: "Quotes: a text, as it is. No quotes: a name, and Python looks for its value.",
  }),
  item({
    id: "py0.first-error",
    kind: "debug",
    title: "Your first red message",
    mobile: ["py-start-1"],
    concepts: ["python-programs", "reading-tracebacks"],
    goal: "Read an error, repair it, and find the next one.",
    instructions: ["Everybody who writes code gets errors, every day. The message says where Python stopped. Nothing is broken.", "Run this program. Read the line number and the message, repair that line, and run again. There are two mistakes: the first one hides the second one.", "At the end, the program shows 72."],
    starter: `price = 24\nquantity = 3\ntotal = pirce * quantity\nprint(total\n`,
    solution: `price = 24\nquantity = 3\ntotal = price * quantity\nprint(total)\n`,
    tests: `
def test_shown():
    """The program shows 72."""
    assert _lines() == ["72"], f"The program shows: {_shown()}."

def test_names():
    """price is still 24, quantity is still 3, and total is 72."""
    assert (price, quantity, total) == (24, 3, 72), f"price, quantity and total are {price}, {quantity} and {total}."
`,
    wrong: [`price = 24\nquantity = 3\ntotal = pirce * quantity\nprint(total)\n`, `print(72)\n`],
    hints: ["Count the parentheses on the last line: each one that opens must close.", "Then compare the names on line 3 with the names on lines 1 and 2, letter by letter.", "total = price * quantity, then print(total)"],
    docs: [["SyntaxError", "Python cannot read the program: a sign is missing, or there is one too many."], ["NameError", "Python does not know this name: often a typing mistake."]],
    takeaway: "Read the message, repair one thing, run again. One error can hide another.",
  }),
  item({
    id: "py0.first-change",
    title: "A value that changes",
    mobile: ["py-start-2"],
    concepts: ["variables-and-types", "arithmetic-operators"],
    goal: "Update a variable from its old value.",
    instructions: ["There are 20 lamps. Three are sold: stock = stock - 3 takes the old value, removes 3, and keeps the result under the same name.", "Five more lamps are sold. Write one line, where the comment says so. The program must show 17, then 12.", "A line that starts with # is a comment: Python does not read it. It is a note for people."],
    starter: `stock = 20\nstock = stock - 3\nprint(stock)\n\n# Five more lamps are sold. Write your line here:\n\nprint(stock)\n`,
    solution: `stock = 20\nstock = stock - 3\nprint(stock)\n\n# Five more lamps are sold. Write your line here:\nstock = stock - 5\nprint(stock)\n`,
    tests: `
def test_stock():
    """At the end, 12 lamps are left."""
    assert stock == 12, f"stock should be 12 at the end; it is {stock}."

def test_shown():
    """The program shows 17, then 12."""
    assert _lines() == ["17", "12"], f"The program shows: {_shown()}."
`,
    wrong: [`stock = 20\nstock = stock - 3\nprint(stock)\nstock - 5\nprint(stock)\n`, `stock = 20\nstock = stock - 3\nprint(stock)\nstock = 5\nprint(stock)\n`],
    hints: ["Your line looks like line 2, with another number.", "stock - 5 alone calculates, but keeps nothing. Start with stock = …", "stock = stock - 5"],
    docs: [["name = name - 5", "The right side uses the old value; then the name gets the new one."], ["# …", "A comment, for people."]],
    takeaway: "= does not mean “is equal to”. It means: calculate the right side, then keep it on the left.",
  }),
  item({
    id: "py0.first-sentence",
    title: "A sentence with values inside",
    mobile: ["py-start-1", "py-start-2"],
    concepts: ["string-formatting", "variables-and-types"],
    goal: "Put variables inside a text.",
    instructions: ["Put the letter f just before the quote: then Python replaces each {name} with its value.", 'For example, f"We have {stock} lamps" gives: We have 12 lamps', "Repair the last line. The program must show: Oak lamp costs 24 euros"],
    starter: `name = "Oak lamp"\nprice = 24\n\nprint("name costs price euros")\n`,
    solution: `name = "Oak lamp"\nprice = 24\n\nprint(f"{name} costs {price} euros")\n`,
    tests: `
def test_name():
    """The sentence starts with the name of the product."""
    assert OUTPUT.startswith("Oak lamp costs"), f"The program shows: {_shown()}."

def test_sentence():
    """The program shows: Oak lamp costs 24 euros."""
    hint = " Put the letter f before the first quote." if "{" in OUTPUT else ""
    assert _lines() == ["Oak lamp costs 24 euros"], f"The program shows: {_shown()}.{hint}"
`,
    wrong: [`name = "Oak lamp"\nprice = 24\nprint("{name} costs {price} euros")\n`, `name = "Oak lamp"\nprice = 24\nprint(f"{name} costs price euros")\n`],
    hints: ["Two changes: the letter f before the quote, and { } around each name.", "Only name and price are variables: costs and euros stay as they are.", 'print(f"{name} costs {price} euros")'],
    docs: [['f"… {name} …"', "A text where each {name} is replaced by its value."]],
    takeaway: "The sentence is written once; the values can change.",
  }),
  item({
    id: "py0.first-list",
    title: "The same thing for every product",
    mobile: ["py-start-4"],
    concepts: ["lists", "loops"],
    goal: "Repeat a line for each item of a list.",
    instructions: [
      "products is a list: several values, between [ and ]. for product in products: takes them one by one. Each time, product is the next one.",
      "The lines that are repeated start with 4 spaces. A line without these spaces is done once, after the loop.",
      "Change the repeated line: show the name of each product. Then add a last line that shows Done, only once.",
    ],
    starter: `products = ["Oak lamp", "Oak box", "Pine shelf"]\n\nfor product in products:\n    print("one more")\n`,
    solution: `products = ["Oak lamp", "Oak box", "Pine shelf"]\n\nfor product in products:\n    print(product)\n\nprint("Done")\n`,
    tests: `
def test_products():
    """The program shows the three products, in order."""
    assert _lines()[:1] == ["Oak lamp"] and [x for x in _lines() if x != "Done"] == ["Oak lamp", "Oak box", "Pine shelf"], f"The program shows: {_shown()}."

def test_done():
    """Done comes once, at the end."""
    assert "Done" in _lines(), "Add a line that shows Done."
    assert _lines().count("Done") == 1, "Done is shown several times: take away the spaces at the start of its line."
    assert _lines()[-1] == "Done", "Done comes last, after the loop."
`,
    wrong: [`products = ["Oak lamp", "Oak box", "Pine shelf"]\nfor product in products:\n    print(product)\n    print("Done")\n`, `products = ["Oak lamp", "Oak box", "Pine shelf"]\nfor product in products:\n    print(products)\nprint("Done")\n`],
    hints: ["product, without s, is the item of this turn. products is the whole list.", "print(product) keeps its 4 spaces. The line for Done has no space before it.", 'for product in products: then, 4 spaces to the right, print(product). At the end, print("Done").'],
    docs: [["for item in items:", "Repeats the lines below it that start with 4 spaces, once for each item."]],
    takeaway: "Three products or three thousand: the program has the same length.",
  }),
  item({
    id: "py0.first-total",
    title: "Add up a list",
    mobile: ["py-start-4"],
    concepts: ["loops", "lists", "arithmetic-operators"],
    goal: "Keep a total that grows at each turn.",
    instructions: ["Think of a till: it starts at 0, and each order adds its amount.", "Replace the ... with the new total: the old total plus the order of this turn. The program must show 71, once."],
    starter: `orders = [24, 12, 35]\ntotal = 0\n\nfor order in orders:\n    total = ...\n\nprint(total)\n`,
    solution: `orders = [24, 12, 35]\ntotal = 0\n\nfor order in orders:\n    total = total + order\n\nprint(total)\n`,
    tests: `
def test_total():
    """total is the sum of the three orders: 71."""
    assert total != 35, "35 is the last order: the loop forgets the others. Add the old total."
    assert total == 71, f"total should be 71; it is {total}."

def test_shown():
    """The program shows 71, only once."""
    assert _lines() == ["71"], f"The program shows: {_shown()}. print(total) goes after the loop, without spaces before it."
`,
    wrong: [`orders = [24, 12, 35]\ntotal = 0\nfor order in orders:\n    total = order\nprint(total)\n`, `orders = [24, 12, 35]\ntotal = 0\nfor order in orders:\n    total = total + order\n    print(total)\n`],
    hints: ["You have done the same with the stock: the old value, and a change.", "Turn by turn, total is 0, then 24, then 36, then 71.", "total = total + order"],
    docs: [["total = total + order", "Adds the order to what was there. total += order does the same."]],
    takeaway: "Start at 0, add at each turn, show at the end. You will use this shape all the time.",
  }),
  item({
    id: "py0.first-choice",
    title: "One line or the other",
    mobile: ["py-start-3"],
    concepts: ["conditionals", "comparisons-and-logic", "loops"],
    goal: "Choose what to do with if and else.",
    instructions: [
      "if checks something. When it is true, Python does the lines just below. When it is not, it does the lines below else.",
      "stock < 5 means: stock is smaller than 5. stock == 0 means: stock is equal to 0 (two = signs, because one = keeps a value).",
      "Harbor & Pine orders more as soon as fewer than 5 pieces are left. Today the program waits until there is nothing left. Change one line.",
    ],
    starter: `stocks = [12, 3, 5, 0]\n\nfor stock in stocks:\n    if stock == 0:\n        print(stock, "order more")\n    else:\n        print(stock, "fine")\n`,
    solution: `stocks = [12, 3, 5, 0]\n\nfor stock in stocks:\n    if stock < 5:\n        print(stock, "order more")\n    else:\n        print(stock, "fine")\n`,
    tests: `
def test_low():
    """3 and 0 are low: order more."""
    assert "3 order more" in _lines() and "0 order more" in _lines(), f"The program shows: {_shown()}."

def test_all():
    """The four stocks, in order, with the right words. Exactly 5 is still fine."""
    assert "5 order more" not in _lines(), "Exactly 5 is still fine: fewer than 5 means < 5."
    assert _lines() == ["12 fine", "3 order more", "5 fine", "0 order more"], f"The program shows: {_shown()}."
`,
    wrong: [`stocks = [12, 3, 5, 0]\nfor stock in stocks:\n    if stock <= 5:\n        print(stock, "order more")\n    else:\n        print(stock, "fine")\n`, `stocks = [12, 3, 5, 0]\nfor stock in stocks:\n    if stock > 5:\n        print(stock, "order more")\n    else:\n        print(stock, "fine")\n`],
    hints: ["Only the line that starts with if changes.", "Fewer than 5: 4 is low, 5 is still fine.", "if stock < 5:"],
    docs: [["if … : / else:", "Each choice has its own lines, 4 spaces to the right."], ["< and <=", "Smaller than; smaller than or equal to."]],
    takeaway: "Always try the number at the limit: here, 5.",
  }),
  item({
    id: "py0.first-function",
    kind: "function",
    title: "Your first function",
    mobile: ["py-start-5", "py-start-3"],
    concepts: ["functions", "conditionals"],
    goal: "Give a name to a small calculation, and use it several times.",
    instructions: [
      "def delivery(total): creates a function: a small machine with a name. It receives a value, here total. return gives the answer back.",
      "Then delivery(20) means: do the calculation with 20.",
      "At Harbor & Pine, delivery costs €5. From €50, it is free: 0. Complete the function. The last two lines already use it: they must show 5, then 0.",
    ],
    starter: `def delivery(total):\n    if ...:\n        return ...\n    else:\n        return ...\n\n\nprint(delivery(20))\nprint(delivery(50))\n`,
    solution: `def delivery(total):\n    if total >= 50:\n        return 0\n    else:\n        return 5\n\n\nprint(delivery(20))\nprint(delivery(50))\n`,
    tests: `
def test_small():
    """Under €50, delivery costs 5."""
    for amount in (0, 20, 49, 49.99):
        assert delivery(amount) == 5, f"delivery({amount}) should give 5; it gives {delivery(amount)}."

def test_free():
    """From €50, delivery is free, and 50 is included."""
    for amount in (50, 51, 200):
        assert delivery(amount) == 0 and delivery(amount) is not None, f"delivery({amount}) should give 0; it gives {delivery(amount)}."

def test_new_amounts():
    """It works with other amounts too."""
    import random
    draw = random.Random(SEED)
    for amount in [draw.randrange(0, 120) for _ in range(20)]:
        assert delivery(amount) == (0 if amount >= 50 else 5), f"delivery({amount}) gives {delivery(amount)}."
`,
    wrong: [`def delivery(total):\n    if total > 50:\n        return 0\n    else:\n        return 5\n`, `def delivery(total):\n    if total >= 50:\n        print(0)\n    else:\n        print(5)\n`],
    hints: ["Three things to replace: the check, the answer when it is true, the answer when it is not.", "From 50, 50 included, is written total >= 50.", "if total >= 50: return 0 — else: return 5"],
    docs: [["def name(value):", "Creates a function. Its lines start with 4 spaces."], ["return", "Gives the answer back and leaves the function."], [">=", "Greater than or equal to."]],
    takeaway: "print shows a value to a person. return gives it to the program, which can use it again.",
  }),
];
