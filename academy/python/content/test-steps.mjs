// First steps with errors and tests: read what Python says, find where a figure
// goes wrong, write a check that can fail, repair without breaking the rest.
// Before the "Errors, debugging and tests" module, which has two activities
// where you write tests, then one of more than a hundred lines.
import { but, tests } from "./web-steps.mjs";

const step = (e) => ({ version: 1, kind: "tests", mobile: ["py-test-1"], ...e });

// The learner's own tests, run against several versions of the function.
const JUDGE = `
import types as _types

def _fails(source):
    """Names of the learner's tests that fail when the function is replaced."""
    other = {}
    exec(source, other)
    names = []
    for name, fn in LEARNER_TESTS.items():
        g = dict(fn.__globals__)
        g.update({k: v for k, v in other.items() if not k.startswith("__")})
        try:
            _types.FunctionType(fn.__code__, g, name, fn.__defaults__, fn.__closure__)()
        except Exception:
            names.append(name)
    return names

def _written(count):
    n = len(LEARNER_TESTS)
    assert n >= count, f"Tests found: {n}. Write at least {count} functions whose name starts with test_."

def _agree(source):
    names = _fails(source)
    assert not names, f"The function is right, but this test says no: {names[0]}. Compute the expected value again by hand."

def _notice(source, what):
    assert LEARNER_TESTS, "There is no test yet: write a function whose name starts with test_."
    assert _fails(source), what
`;

const S = {
  total: `def order_total(lines, shipping):
    total = 0
    for quantity, price in lines:
        total += quantity * price
    return total + shipping


print(order_total([(2, 10), (1, 24)], 5))   # 49 is expected
`,
  discount: `def discounted(price, percent):
    return round(price * (1 - percent / 100), 2)


def test_lamp():
    assert discounted(50, 20) == 40


def test_no_discount():
    assert discounted(80, 0) == 80
`,
  edge: `def shipping(total):
    if total >= 50:
        return 0
    return 5


def test_small_order():
    assert shipping(20) == 5


def test_exactly_50():
    assert shipping(50) == 0


def test_just_below():
    assert shipping(49.99) == 5
`,
  best: `def best_seller(sales):
    best = None
    for name, quantity in sales.items():
        if best is None or quantity > sales[best]:
            best = name
    return best


def test_best_in_the_middle():
    assert best_seller({"Mug": 3, "Lamp": 9, "Chair": 4}) == "Lamp"


def test_nothing_sold():
    assert best_seller({}) is None


def test_same_quantity():
    assert best_seller({"Mug": 5, "Lamp": 5}) == "Mug"
`,
  empty: `def initials(name):
    return "".join(word[0].upper() for word in name.split())


def test_two_words():
    assert initials("Ada Lovelace") == "AL"


def test_small_letters():
    assert initials("mei lin") == "ML"


def test_extra_spaces():
    assert initials("  Omar   Haddad ") == "OH"
`,
  bug: `def split_bill(total, people):
    share = round(total / people, 2)
    shares = [share] * people
    shares[0] = round(total - share * (people - 1), 2)
    return shares


def test_four_people():
    assert split_bill(100, 4) == [25, 25, 25, 25]


def test_nothing_is_lost():
    assert round(sum(split_bill(10, 3)), 2) == 10
`,
  narrow: `def read_quantities(texts):
    quantities = []
    refused = []
    for text in texts:
        try:
            quantities.append(int(text))
        except ValueError:
            refused.append(text)
    return quantities, refused


print(read_quantities(["3", "12", "two", "7"]))
# ([3, 12, 7], ['two'])
`,
};
const TOTAL_BAD = but(S.total, ["        total += quantity * price\n    return total + shipping", "        total += quantity * price + shipping\n    return total"]);
const DISCOUNT = S.discount.split("\n\n\ndef test_")[0];
const EDGE = S.edge.split("\n\n\ndef test_")[0];
const BEST = S.best.split("\n\n\ndef test_")[0];
const INITIALS = S.empty.split("\n\n\ndef test_")[0];
const SPLIT_BAD = "def split_bill(total, people):\n    share = round(total / people, 2)\n    return [share] * people";
const SPLIT = S.bug.split("\n\n\ndef test_")[0];
const EMPTY_TESTS = `${INITIALS}


def test_two_words():
    initials("Ada Lovelace") == "AL"


def test_small_letters():
    assert initials("mei lin") == initials("mei lin")


def test_extra_spaces():
    result = initials("  Omar   Haddad ")
    assert result
`;
const NARROW_BAD = `def read_quantities(texts):
    quantities = []
    refused = []
    for text in texts:
        try:
            quantities.append(int(text))
        except Exception:
            pass
    return quantities, refused


print(read_quantities(["3", "12", "two", "7"]))
# ([3, 12, 7], ['two'])
`;
const src = (code) => JSON.stringify(code);

export const TEST_STEPS = {
  id: "tests-first-steps",
  title: "When it goes wrong: first steps",
  summary: "Read an error, find where a figure goes wrong, write tests that can really fail, and repair without breaking the rest. Useful for your code and for code written by an AI.",
  recap: "On mobile: errors and tests, as questions. Here: you repair programs, and your tests are tried on faulty versions.",
  exercises: [
    {
      id: "py9.fix-read",
      version: 1,
      kind: "questions",
      mobile: ["py-err-1"],
      title: "What is Python telling you?",
      concepts: ["reading-tracebacks"],
      goal: "Read an error from its last line, then go up to your own line.",
      instructions: [
        "Three programs stopped. Below is the end of what Python wrote for each one.",
        "Start with the last line: the kind of error, then the message. Then look just above it for the line of the program.",
      ],
      code: `A  line 4, in <module>
     print("Total: " + total)
   TypeError: can only concatenate
   str (not "int") to str

B  line 7, in <module>
     print(prices["lamp"])
   KeyError: 'lamp'

C  line 9, in <module>
     print(average([]))
   line 2, in average
     return sum(v) / len(v)
   ZeroDivisionError: division by zero`,
      questions: [
        { id: "q_type", prompt: "Program A: what is wrong?", options: ["The variable total does not exist", "Text and a number are added together", "The quotation marks are not closed", "The total is too large for the line"], answer: 1, explain: "+ joins two texts or adds two numbers, never one of each. f\"Total: {total}\" solves it.", skill: "python.reading-tracebacks.read" },
        { id: "q_key", prompt: "Program B: the dictionary holds \"Lamp\": 24. Why does it stop?", options: ["A dictionary cannot hold a price", "The price should be written in quotation marks", "Line 7 comes before the dictionary is made", "\"lamp\" and \"Lamp\" are two different keys"], answer: 3, explain: "KeyError gives the key that was not found. Compare it letter by letter with the keys you have.", skill: "python.reading-tracebacks.read" },
        { id: "q_where", prompt: "Program C: on which line did the division fail?", options: ["Line 2, inside the function", "Line 9, where the function is called", "Between the two lines", "Python does not say it"], answer: 0, explain: "The last line number is where it stopped. The ones above show how the program got there.", skill: "python.reading-tracebacks.read" },
        { id: "q_cause", prompt: "Program C: where does the problem come from?", options: ["The sign / is not allowed inside a function", "The function sum does not work with lists", "The list given on line 9 is empty", "Line 2 is written with the wrong spaces"], answer: 2, explain: "It fails on line 2, but the empty list comes from line 9. The place of the error and its cause are often different.", skill: "python.reading-tracebacks.read" },
      ],
      hints: ["The kind of error is the first word of the last line.", "B: read the key in the message, with its capital letters.", "C: two lines are named. The lower one is where Python stopped."],
      docs: [["Three common errors", "TypeError: this operation does not work with this kind of value. KeyError: the key is not in the dictionary. ZeroDivisionError: a division by 0."]],
      takeaway: "Last line first: what happened. Then go up: where, and with which values.",
    },
    step({
      id: "py9.fix-print",
      kind: "debug",
      title: "Repair: no error, wrong total",
      concepts: ["debugging-and-logging", "loops"],
      goal: "Find where a figure goes wrong when Python says nothing.",
      instructions: [
        "Two mugs at €10, one lamp at €24, €5 of shipping: the customer should pay €49. The program says 54, with no error message.",
        "Add print(quantity, price, total) at the end of the loop and run it. Compare each line with your own calculation. Where is the first difference?",
        "Repair order_total(lines, shipping). It must work for any order. You can leave your print or take it out.",
      ],
      starter: TOTAL_BAD,
      solution: S.total,
      tests: tests(`
def _check(lines, shipping, expected):
    got = order_total(lines, shipping)
    assert got is not None, "Your function gives nothing back. Is the return missing?"
    assert got == expected, f"order_total({lines}, {shipping}): expected {expected}. Your function gives {got}."

def test_example():
    """Two mugs, one lamp and €5 of shipping: 49."""
    _check([(2, 10), (1, 24)], 5, 49)

def test_one_line():
    """An order with a single line."""
    _check([(3, 8)], 4, 28)

def test_no_line():
    """Nothing in the order yet: only the shipping."""
    _check([], 6, 6)

def test_new_data():
    """Another order, different at every test run."""
    r = _random.Random(SEED)
    lines = [(r.randint(1, 5), r.randint(3, 60)) for _ in range(r.randint(3, 6))]
    _check(lines, 7, sum(q * p for q, p in lines) + 7)`),
      wrong: [
        TOTAL_BAD,
        but(S.total, ["    return total + shipping", "    return total"]),
        but(S.total, ["    return total + shipping", "    return 49"]),
        but(S.total, ["    return total + shipping", "        return total + shipping"]),
        but(TOTAL_BAD, ["    return total\n", "    return total - shipping\n"]),
      ],
      hints: [
        "After the first line of the order, the total should be 20. What does your print show?",
        "The shipping is paid once for the order, not once for each line.",
        "Inside the loop: total += quantity * price. After the loop: return total + shipping.",
      ],
      docs: [["print to investigate", "Print the values at each turn, then look for the first line that differs from your own calculation. Everything before it is right."], ["A bug without error", "Python only stops when it cannot continue. A wrong formula runs very well."]],
      takeaway: "Look for the first wrong value, not the last one.",
      skill: "python.loops.write",
    }),
    step({
      id: "py9.fix-first-test",
      title: "Your first two tests",
      concepts: ["testing-with-pytest", "functions"],
      goal: "Write what must be true, so the computer can check it for you.",
      instructions: [
        "discounted(price, percent) is given, and it is right: 20% off €50 gives €40.",
        "A test is a function whose name starts with test_. Inside, assert says what must be true: assert discounted(50, 20) == 40.",
        "Write at least two tests with values that you computed yourself. Choose a price that is not 100.",
        "Check my answer runs your tests on this function, then on faulty versions. Good tests accept the first and refuse the others.",
      ],
      starter: `${DISCOUNT}


def test_lamp():
    ...
`,
      solution: S.discount,
      tests: tests(JUDGE + `
def test_you_wrote_tests():
    """You wrote at least two tests."""
    _written(2)

def test_right_function():
    """Your tests accept the right function."""
    _written(1)
    _agree(${src(DISCOUNT)})

def test_catch_amount():
    """They refuse a version that takes off €20 instead of 20%."""
    _notice("def discounted(price, percent):\\n    return round(price - percent, 2)\\n", "A version that takes off euros instead of percent passes all your tests. With a price of 100, both give the same result: use another price.")

def test_catch_only_part():
    """They refuse a version that gives the discount instead of the price to pay."""
    _notice("def discounted(price, percent):\\n    return round(price * percent / 100, 2)\\n", "A version that gives the discount instead of the new price passes all your tests. With 50%, both are the same: use another percentage.")

def test_catch_no_change():
    """They refuse a version that never changes the price."""
    _notice("def discounted(price, percent):\\n    return price\\n", "A version that never changes the price passes all your tests. Write a test with a real discount.")`),
      wrong: [
        `${DISCOUNT}\n\n\ndef test_a():\n    assert discounted(100, 20) == 80\n\n\ndef test_b():\n    assert discounted(100, 5) == 95\n`,
        `${DISCOUNT}\n\n\ndef test_a():\n    assert discounted(80, 0) == 80\n\n\ndef test_b():\n    assert discounted(40, 0) == 40\n`,
        `${DISCOUNT}\n\n\ndef test_a():\n    assert discounted(50, 20) == 30\n\n\ndef test_b():\n    assert discounted(10, 10) == 9\n`,
        `${DISCOUNT}\n\n\ndef test_a():\n    discounted(50, 20) == 40\n\n\ndef test_b():\n    discounted(10, 10) == 9\n`,
        `${DISCOUNT}\n\n\ndef test_a():\n    assert discounted(50, 20) == 40\n`,
      ],
      hints: [
        "Compute by hand first: 20% of 50 is 10, so the price is 40.",
        "In the function test_lamp, replace the three dots with assert discounted(50, 20) == 40.",
        "For the second one, for example: def test_no_discount(): and inside, assert discounted(80, 0) == 80.",
      ],
      docs: [["assert", "assert something: if it is true, nothing happens. If it is false, the test fails."], ["pytest", "The tool that finds and runs the functions test_… on a computer. Here, Academy does the same."]],
      takeaway: "Compute the expected value yourself. Never copy it from the program.",
      skill: "python.testing-with-pytest.test",
    }),
    step({
      id: "py9.fix-edge",
      title: "Exactly €50",
      concepts: ["testing-with-pytest", "conditionals"],
      goal: "Aim your tests at the limit, where most mistakes hide.",
      instructions: [
        "Shipping costs €5. It is free from €50: at exactly €50, the customer pays nothing.",
        "shipping(total) is right. One test is given, with an order of €20.",
        "Add at least two tests, so that a wrong limit is noticed: one just at the limit and one just below it.",
      ],
      starter: `${EDGE}


def test_small_order():
    assert shipping(20) == 5


# Add your tests here.
`,
      solution: S.edge,
      tests: tests(JUDGE + `
def test_you_wrote_tests():
    """At least three tests, with the one that was given."""
    _written(3)

def test_right_function():
    """Your tests accept the right function."""
    _written(1)
    _agree(${src(EDGE)})

def test_catch_strict_limit():
    """They refuse a version where shipping is free only above €50."""
    _notice(${src(EDGE.replace(">= 50", "> 50"))}, "A version with > instead of >= passes all your tests. Which total makes the difference between the two?")

def test_catch_low_limit():
    """They refuse a version where shipping is free from €49."""
    _notice(${src(EDGE.replace(">= 50", ">= 49"))}, "A version that is free from 49 passes all your tests. Try a total just below 50, such as 49.99.")

def test_catch_never_free():
    """They refuse a version where shipping is never free."""
    _notice("def shipping(total):\\n    return 5\\n", "A version that always asks for 5 passes all your tests.")`),
      wrong: [
        `${EDGE}\n\n\ndef test_a():\n    assert shipping(20) == 5\n\n\ndef test_b():\n    assert shipping(80) == 0\n\n\ndef test_c():\n    assert shipping(200) == 0\n`,
        `${EDGE}\n\n\ndef test_a():\n    assert shipping(20) == 5\n\n\ndef test_b():\n    assert shipping(50) == 0\n\n\ndef test_c():\n    assert shipping(51) == 0\n`,
        `${EDGE}\n\n\ndef test_a():\n    assert shipping(20) == 5\n\n\ndef test_b():\n    assert shipping(50) == 5\n\n\ndef test_c():\n    assert shipping(49.99) == 5\n`,
        `${EDGE}\n\n\ndef test_a():\n    assert shipping(49.99) == 5\n\n\ndef test_b():\n    assert shipping(50.01) == 0\n\n\ndef test_c():\n    assert shipping(0) == 5\n`,
      ],
      hints: [
        "With 20 and 200, almost every wrong limit gives the right answer. Go closer to 50.",
        "Test 50 itself: the rule says “from €50”, so shipping is 0.",
        "Then test 49.99, where the customer still pays 5.",
      ],
      docs: [["The limit and its neighbours", "For a rule with a number, test the number itself and the value just before it. This is where > and >= give different answers."]],
      takeaway: "One test at the limit is worth ten far away from it.",
      skill: "python.testing-with-pytest.test",
    }),
    step({
      id: "py9.fix-odd-cases",
      title: "What if nothing was sold?",
      concepts: ["testing-with-pytest", "dictionaries"],
      goal: "Think of the cases that nobody mentions: nothing, or two winners.",
      instructions: [
        "best_seller(sales) receives a dictionary such as {\"Mug\": 3, \"Lamp\": 9} and gives the name of the product sold most.",
        "Its rules: with an empty dictionary, it gives None. If two products are equal, it gives the first one.",
        "The function is right. Write at least three tests: an ordinary day, a day with no sale, and two products with the same quantity.",
        "In the ordinary day, do not put the best product first. A version that always takes the first one would pass.",
      ],
      starter: `${BEST}


def test_best_in_the_middle():
    ...
`,
      solution: S.best,
      tests: tests(JUDGE + `
def test_you_wrote_tests():
    """You wrote at least three tests."""
    _written(3)

def test_right_function():
    """Your tests accept the right function."""
    _written(1)
    _agree(${src(BEST)})

def test_catch_first():
    """They refuse a version that always gives the first product."""
    _notice("def best_seller(sales):\\n    return next(iter(sales), None)\\n", "A version that always gives the first product passes all your tests. Put the best one in another place.")

def test_catch_quantity():
    """They refuse a version that gives the quantity instead of the name."""
    _notice("def best_seller(sales):\\n    return max(sales.values(), default=None)\\n", "A version that gives 9 instead of \\"Lamp\\" passes all your tests.")

def test_catch_empty():
    """They refuse a version that stops with an error when nothing was sold."""
    _notice("def best_seller(sales):\\n    return max(sales, key=sales.get)\\n", "A version that stops with an error on an empty dictionary passes all your tests. Try best_seller({}).")

def test_catch_equal():
    """They refuse a version that gives the last of two equal products."""
    _notice(${src(BEST.replace("quantity > sales", "quantity >= sales"))}, "A version that gives the last of two equal products passes all your tests. Try two products with the same quantity.")`),
      wrong: [
        `${BEST}\n\n\ndef test_a():\n    assert best_seller({"Lamp": 9, "Mug": 3}) == "Lamp"\n\n\ndef test_b():\n    assert best_seller({}) is None\n\n\ndef test_c():\n    assert best_seller({"Mug": 5, "Lamp": 5}) == "Mug"\n`,
        `${BEST}\n\n\ndef test_a():\n    assert best_seller({"Mug": 3, "Lamp": 9}) == "Lamp"\n\n\ndef test_b():\n    assert best_seller({"Mug": 3, "Lamp": 2}) == "Mug"\n\n\ndef test_c():\n    assert best_seller({"Mug": 5, "Lamp": 5}) == "Mug"\n`,
        `${BEST}\n\n\ndef test_a():\n    assert best_seller({"Mug": 3, "Lamp": 9}) == "Lamp"\n\n\ndef test_b():\n    assert best_seller({}) is None\n\n\ndef test_c():\n    assert best_seller({"Mug": 5}) == "Mug"\n`,
        `${BEST}\n\n\ndef test_a():\n    assert best_seller({"Mug": 3, "Lamp": 9})\n\n\ndef test_b():\n    assert not best_seller({})\n\n\ndef test_c():\n    assert best_seller({"Mug": 5, "Lamp": 5})\n`,
      ],
      hints: [
        "One test for each rule: ordinary, empty, equal.",
        "For the empty day: assert best_seller({}) is None. None is tested with is.",
        "For the equal products: assert best_seller({\"Mug\": 5, \"Lamp\": 5}) == \"Mug\".",
      ],
      docs: [["Cases to try each time", "Nothing at all. A single element. Two that are equal. The best one at the beginning, in the middle and at the end."], ["is None", "The usual way to check for None: assert result is None."]],
      takeaway: "Ask about the empty case before a customer finds it.",
      skill: "python.testing-with-pytest.test",
    }),
    step({
      id: "py9.fix-empty-tests",
      title: "Tests that never say no",
      concepts: ["testing-with-pytest", "reviewing-generated-code"],
      goal: "Notice tests that look good and check nothing.",
      instructions: [
        "An AI wrote initials(name) and three tests. All three pass, and it says that everything is checked. But these tests also pass when the function is wrong.",
        "The function is right. Read each test and ask: what would make it fail?",
        "Repair all three. Each one keeps its name and its example, and compares the result with the letters you expect: \"AL\", \"ML\" and \"OH\".",
      ],
      starter: EMPTY_TESTS,
      solution: S.empty,
      tests: tests(JUDGE + `
def _can_fail(name):
    assert name in LEARNER_TESTS, f"The test {name} is missing. Keep the three names."
    wrong = ["def initials(name):\\n    return 'ZZ'\\n", "def initials(name):\\n    return name\\n"]
    assert all(name in _fails(w) for w in wrong), f"{name} still passes with a function that always answers \\"ZZ\\", or gives the whole name back. What does it compare?"

def test_right_function():
    """The three tests accept the right function."""
    _written(3)
    _agree(${src(INITIALS)})

def test_two_words_can_fail():
    """test_two_words notices a wrong answer."""
    _can_fail("test_two_words")

def test_small_letters_can_fail():
    """test_small_letters notices a wrong answer, and letters that stay small."""
    _can_fail("test_small_letters")
    assert "test_small_letters" in _fails(${src(INITIALS.replace(".upper()", ""))}), "test_small_letters accepts a version that gives \\"ml\\". Keep the example in small letters and expect \\"ML\\"."

def test_extra_spaces_can_fail():
    """test_extra_spaces notices a wrong answer, and a version that stops because of the spaces."""
    _can_fail("test_extra_spaces")
    assert "test_extra_spaces" in _fails(${src(INITIALS.replace(".split()", '.split(" ")'))}), "test_extra_spaces accepts a version that fails with several spaces. Keep the example with its spaces."`),
      wrong: [
        EMPTY_TESTS,
        but(EMPTY_TESTS, ['    initials("Ada Lovelace") == "AL"', '    assert initials("Ada Lovelace") == "AL"']),
        but(S.empty, ['initials("mei lin") == "ML"', 'initials("Mei Lin") == "ML"']),
        but(S.empty, ['initials("  Omar   Haddad ") == "OH"', 'initials("Omar Haddad") == "OH"']),
        but(S.empty, ['assert initials("Ada Lovelace") == "AL"', 'assert len(initials("Ada Lovelace")) == 2']),
        but(S.empty, ['== "OH"', '== "OMHA"']),
      ],
      hints: [
        "First test: one word is missing before the comparison. Without it, Python computes the comparison and forgets the result.",
        "Second test: it compares the function with itself, so it is always true. Write the letters that you expect.",
        "Third test: any text that is not empty passes. Compare with \"OH\".",
      ],
      docs: [["Three empty tests", "No assert: nothing is checked. The function on both sides: always equal. assert result: any answer that is not empty is accepted."], ["Try your test", "Break the function on purpose, for one minute. If the test still passes, it checks nothing."]],
      takeaway: "A test that cannot fail gives confidence and no information.",
      skill: "python.testing-with-pytest.test",
      objectives: { test_two_words_can_fail: "python.reviewing-generated-code.debug", test_small_letters_can_fail: "python.reviewing-generated-code.debug" },
    }),
    step({
      id: "py9.fix-bug-first",
      kind: "regression",
      title: "First show the bug, then repair",
      concepts: ["testing-with-pytest", "arithmetic-operators"],
      goal: "Turn a complaint into a test, so that the bug never comes back.",
      instructions: [
        "A customer writes: “Three of us shared a bill of €10. We each paid €3.33, and one cent is missing.”",
        "First write a test that shows the problem: with €10 and 3 people, the shares must add up to 10. Use round(…, 2) on the sum. On the function as it is, this test must fail.",
        "Then repair split_bill(total, people). The first person pays the cents that are left over: [3.34, 3.33, 3.33]. When the bill divides exactly, nothing changes.",
        "Keep test_four_people: what worked must still work.",
      ],
      starter: `${SPLIT_BAD}


def test_four_people():
    assert split_bill(100, 4) == [25, 25, 25, 25]


# Write here the test that shows the missing cent.
`,
      solution: S.bug,
      tests: tests(JUDGE + `
def _check(total, people, expected):
    got = split_bill(total, people)
    assert got is not None, "split_bill gives nothing back. Is the return missing?"
    assert [round(x, 2) for x in got] == expected, f"split_bill({total}, {people}): expected {expected}. Your function gives {got}."

def test_shows_the_bug():
    """One of your tests fails on the first version, the one with the missing cent."""
    _written(2)
    _notice(${src(SPLIT_BAD)}, "All your tests accept the first version, so none of them shows the missing cent. Test that the shares of split_bill(10, 3) add up to 10.")

def test_right_function():
    """Your tests accept a repaired version."""
    _written(1)
    _agree(${src(SPLIT)})

def test_repaired():
    """€10 for 3 people: 3.34, 3.33 and 3.33."""
    _check(10, 3, [3.34, 3.33, 3.33])

def test_still_works():
    """What worked before still works: exact divisions, and one person."""
    _check(100, 4, [25, 25, 25, 25])
    _check(18.5, 1, [18.5])

def test_new_data():
    """Other bills, different at every test run: no cent is lost, and the others pay the same."""
    r = _random.Random(SEED)
    for _ in range(20):
        cents, people = r.randint(500, 20000), r.randint(2, 9)
        share = round(cents / 100 / people, 2)
        _check(cents / 100, people, [round(cents / 100 - share * (people - 1), 2)] + [share] * (people - 1))`),
      wrong: [
        `${SPLIT_BAD}\n\n\ndef test_four_people():\n    assert split_bill(100, 4) == [25, 25, 25, 25]\n\n\ndef test_b():\n    assert round(sum(split_bill(10, 3)), 2) == 10\n`,
        `${SPLIT}\n\n\ndef test_four_people():\n    assert split_bill(100, 4) == [25, 25, 25, 25]\n\n\ndef test_b():\n    assert split_bill(90, 3) == [30, 30, 30]\n`,
        but(S.bug, ["shares[0] = round(total - share * (people - 1), 2)", "shares[0] = share + 0.01"]),
        but(S.bug, ["shares[0]", "shares[-1]"]),
        but(S.bug, ["    share = round(total / people, 2)\n    shares = [share] * people\n    shares[0] = round(total - share * (people - 1), 2)\n    return shares", "    return [total / people] * people"]),
      ],
      hints: [
        "The test: assert round(sum(split_bill(10, 3)), 2) == 10. The first version gives 9.99, so it fails: that is what you want.",
        "The others pay share * (people - 1) together. The first person pays the rest.",
        "shares = [share] * people, then shares[0] = round(total - share * (people - 1), 2), then return shares.",
      ],
      docs: [["Why the test comes first", "It proves that you understood the complaint. After the repair it turns green, and it stays there to watch over the function."], ["round(sum(…), 2)", "Computers add decimal numbers with tiny errors: 0.1 + 0.2 gives 0.30000000000000004. Round amounts of money before you compare them."]],
      takeaway: "Each bug you repair leaves a test behind.",
      skill: "python.testing-with-pytest.debug",
      objectives: { test_shows_the_bug: "python.testing-with-pytest.test" },
    }),
    step({
      id: "py9.fix-hidden-error",
      kind: "debug",
      title: "Repair: the error that nobody sees",
      concepts: ["exception-handling", "data-validation"],
      goal: "Catch only the error you expect, and say what was refused.",
      instructions: [
        "A program reads the quantities typed in a form. “two” is not a number, so it skips this line and says nothing. The manager finds a total that is too low, and no explanation.",
        "Repair read_quantities(texts). It gives back two lists: the numbers, and the texts that were refused.",
        "Catch only ValueError, the error of int(\"two\"). Any other problem must stop the program, because it is a mistake to repair and not a line to skip.",
      ],
      starter: NARROW_BAD,
      solution: S.narrow,
      tests: tests(`
def _check(texts, expected):
    got = read_quantities(texts)
    assert got is not None, "Your function gives nothing back. Is the return missing?"
    assert isinstance(got, tuple) and len(got) == 2, f"Two lists are expected: the numbers, then the refused texts. Yours: {got!r}."
    assert (list(got[0]), list(got[1])) == expected, f"For {texts}, expected {expected}. Your function gives {got}."

def test_example():
    """“two” is refused, and the program says so."""
    _check(["3", "12", "two", "7"], ([3, 12, 7], ["two"]))

def test_all_good():
    """Only numbers: nothing is refused."""
    _check(["1", " 4 ", "0"], ([1, 4, 0], []))

def test_nothing_good():
    """An empty text and a decimal number are refused too."""
    _check(["", "2.5"], ([], ["", "2.5"]))

def test_other_errors_are_not_hidden():
    """A value that is not a text, such as None, is a mistake in the program: it must stop."""
    try:
        got = read_quantities(["3", None])
    except TypeError:
        return
    except Exception as e:
        raise AssertionError(f"int(None) stops with a TypeError. Your function changed it into {type(e).__name__}: let it through.")
    raise AssertionError(f"With None in the list, your function gives {got} and says nothing. Catch only ValueError.")

def test_new_data():
    """Another form, different at every test run."""
    r = _random.Random(SEED)
    texts = [str(r.randint(0, 99)) if r.random() < 0.6 else r.choice(["many", "?", "1,5", "n/a"]) for _ in range(12)]
    _check(texts, ([int(t) for t in texts if t.isdigit()], [t for t in texts if not t.isdigit()]))`),
      wrong: [
        NARROW_BAD,
        but(NARROW_BAD, ["            pass", "            refused.append(text)"]),
        but(S.narrow, ["            refused.append(text)", "            pass"]),
        but(S.narrow, ["except ValueError", "except (ValueError, TypeError)"]),
        but(S.narrow, ["            refused.append(text)", "            quantities.append(0)\n            refused.append(text)"]),
        but(S.narrow, ["            refused.append(text)", "            refused.append(text)\n            break"]),
      ],
      hints: [
        "except Exception catches everything, even the mistakes of the programmer. Write the name of the error you expect.",
        "pass does nothing. Replace it: keep the text in the list refused.",
        "except ValueError: on one line, then refused.append(text) below it.",
      ],
      docs: [["ValueError and TypeError", "int(\"two\") gives a ValueError: a text, but not a number. int(None) gives a TypeError: not even a text."], ["except … pass", "Code written by an AI often holds these two lines. They make the error disappear, not the problem."]],
      takeaway: "Skipping a line can be right. Skipping it in silence never is.",
      skill: "python.exception-handling.write",
    }),
  ],
};
