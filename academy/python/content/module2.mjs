// Module 2 — Errors, debugging and tests. Builds on the mobile units
// py-err-1…4, py-7, py-pratiques-1, py-test-1 and py-audit-1. Four kinds of
// activity: read a traceback and explain it (questions, no Python run),
// repair a program (debug), write input checks and error handling
// (function), write tests that catch faulty versions of a function
// (test-writing: the learner's tests are run against the correct code and
// against "mutants"), and change code without breaking it (regression).
// pytest is NOT used in the browser: tests are plain functions with assert,
// the style pytest runs unchanged on a computer.

import { UTM_SCRIPT } from "./module1.mjs";

// Checker shared by the test-writing exercises. LEARNER_TESTS holds the
// learner's own test_ functions (the harness passes them; it never reports
// them as results). Each implementation is run under every learner test;
// a test "catches" a version when it fails on it (any exception).
const MUTATION_CHECKER = `
import types as _types

def _run_learner_tests(impl_src):
    """Number of learner tests that fail when the function is replaced by impl_src."""
    impl = {}
    exec(impl_src, impl)
    failing = 0
    for name, fn in LEARNER_TESTS.items():
        g = dict(fn.__globals__)
        g.update({k: v for k, v in impl.items() if not k.startswith("__")})
        probe = _types.FunctionType(fn.__code__, g, name, fn.__defaults__, fn.__closure__)
        try:
            probe()
        except Exception:
            failing += 1
    return failing
`;

const REPORT_BROKEN = `campaigns = [
    {"name": "Spring brand", "spend": 1200.0, "conversions": 48},
    {"name": "Lookalike", "spend": 1800.0, "conversions": 40}
    {"name": "Coupons", "spend": 1500.0, "conversions": 74},
]

total = 0
for c in campaigns
    total += c["spend"]
  print("Total spend:", total)
`;

export const MODULE2 = {
  id: "errors-debugging-tests",
  title: "Errors, debugging and tests",
  summary: "Read a traceback, repair a program, validate inputs, handle errors, write tests that catch real bugs, change code without breaking it — and audit code written by an AI.",
  recap: "On mobile: Read an error, Everyday errors, Handle errors, Writing clean code, Testing Python code, The AI wrote this for you. Here you meet those errors in your own programs and write the tests yourself. Tests run as plain functions with assert — the style pytest runs on a computer; pytest itself is not available in the browser.",
  exercises: [
    {
      id: "py2.traceback",
      version: 1,
      kind: "questions",
      title: "Read a traceback",
      mobile: ["py-err-1", "py-err-2", "py-7"],
      concepts: ["reading-tracebacks"],
      goal: "Find the line, the error and its cause — before touching the code.",
      instructions: ["A colleague's weekly report crashed. Here is the end of the program and what Python printed. Answer the three questions; nothing runs here."],
      code: `9   for row in rows:
10      channel = row["channel"]
11      spend = float(row["spend"])
12      conversions = int(row["Conversions"])
13      totals[channel] = totals.get(channel, 0) + spend

Traceback (most recent call last):
  File "report.py", line 12, in <module>
    conversions = int(row["Conversions"])
                      ~~~^^^^^^^^^^^^^^^
KeyError: 'Conversions'`,
      questions: [
        { id: "q_line", prompt: "On which line did the program stop?", options: ["Line 9", "Line 12", "Line 13", "The last line of the file"], answer: 1, explain: "The last \"File … line\" before the error names the line that was running: line 12.", skill: "python.reading-tracebacks.read" },
        { id: "q_type", prompt: "What kind of error is it?", options: ["The file was not found", "A dictionary key does not exist", "Text cannot be converted to a number", "A list is too short"], answer: 1, explain: "KeyError: the dictionary row has no key 'Conversions'.", skill: "python.reading-tracebacks.read" },
        { id: "q_cause", prompt: "What is the most likely cause?", options: ["The CSV is empty", "The column is called conversions (lower case) in the file", "int() cannot read numbers", "The loop runs once too often"], answer: 1, explain: "Keys are case-sensitive. Lines 10 and 11 read 'channel' and 'spend' in lower case, so the header is lower case: row['conversions'].", skill: "python.reading-tracebacks.debug" },
      ],
      hints: ["Read the traceback from the bottom: the last line names the error.", "The line just above the error shows the code that failed.", "Compare the key on line 12 with the keys on lines 10 and 11."],
      docs: [["Traceback", "The last line is the error (type: message); the lines above show where it happened, most recent last."]],
      takeaway: "Read before you fix: the line, the type and the message usually tell you the cause.",
    },
    {
      id: "py2.repair-syntax",
      version: 1,
      kind: "debug",
      title: "Repair a program that will not start",
      mobile: ["py-err-1", "py-7", "py-start-3"],
      concepts: ["reading-tracebacks", "loops"],
      goal: "Fix syntax and indentation errors one at a time, reading Python's messages.",
      instructions: ["This report does not even start. Run it, read the error, fix that one, run again. There are three problems.", "When it works, it prints: Total spend: 4500.0"],
      starter: REPORT_BROKEN,
      solution: `campaigns = [
    {"name": "Spring brand", "spend": 1200.0, "conversions": 48},
    {"name": "Lookalike", "spend": 1800.0, "conversions": 40},
    {"name": "Coupons", "spend": 1500.0, "conversions": 74},
]

total = 0
for c in campaigns:
    total += c["spend"]
print("Total spend:", total)
`,
      tests: `def test_runs_and_prints():
    """The program runs and prints the total spend."""
    assert "Total spend: 4500.0" in OUTPUT, f"expected 'Total spend: 4500.0' in the output; got {OUTPUT.strip()!r}"

def test_total_once():
    """The total is printed once, after the loop (not at each turn)."""
    assert OUTPUT.count("Total spend:") == 1, f"printed {OUTPUT.count('Total spend:')} times: the print is inside the loop"
`,
      wrong: [REPORT_BROKEN.replace('"conversions": 40}\n', '"conversions": 40},\n').replace("for c in campaigns\n", "for c in campaigns:\n").replace('  print("Total', '    print("Total')],
      hints: ["The first error is a SyntaxError: a list element is missing something before the next one.", "A for line ends with a colon.", "The print is indented by 2 spaces: Python cannot tell where it belongs. At 0 spaces it runs once, after the loop."],
      docs: [["SyntaxError", "Python could not read the code; the ^ points near the problem (sometimes just after it)."], ["IndentationError", "Lines of one block start at the same column; 4 spaces per level."]],
      takeaway: "Fix one error at a time and run again: the next message is often clearer once the first problem is gone.",
      skill: "python.reading-tracebacks.debug",
    },
    {
      id: "py2.parse-amount",
      version: 1,
      kind: "function",
      title: "Amounts typed by people",
      mobile: ["py-err-2", "py-err-4", "py-2"],
      concepts: ["data-validation", "exception-handling", "variables-and-types"],
      goal: "Turn messy text into a number, and refuse clearly what is not one.",
      instructions: ["An export from a French spreadsheet gives amounts like \"1 200,50\", \"€ 980\", \" 75.5 \".", "Write parse_amount(text): remove spaces (also non-breaking ones, \\u00a0) and a leading €; a single comma is the decimal separator; return a float.", "Empty text, \"n/a\" or anything else that is not a number raises ValueError with a message that quotes the text: ValueError(f\"not an amount: {text!r}\")."],
      starter: `def parse_amount(text):
    return float(text)


print(parse_amount("1 200,50"))   # 1200.5
`,
      solution: `def parse_amount(text):
    cleaned = text.replace("\\u00a0", "").replace(" ", "").removeprefix("€")
    if cleaned.count(",") == 1 and "." not in cleaned:
        cleaned = cleaned.replace(",", ".")
    try:
        return float(cleaned)
    except ValueError:
        raise ValueError(f"not an amount: {text!r}")


print(parse_amount("1 200,50"))   # 1200.5
`,
      tests: `def test_formats():
    """'1 200,50', '€ 980', ' 75.5 ' and '1\\u00a0000' are read correctly."""
    for text, value in [("1 200,50", 1200.5), ("€ 980", 980.0), (" 75.5 ", 75.5), ("1\\u00a0000", 1000.0), ("0,99", 0.99)]:
        assert parse_amount(text) == value, f"parse_amount({text!r}) should be {value}; got {parse_amount(text)!r}"

def test_refuses():
    """Empty text and 'n/a' raise ValueError quoting the text."""
    for text in ["", "n/a", "12,5,0"]:
        try:
            parse_amount(text)
        except ValueError as e:
            assert repr(text) in str(e), f"the message should quote the text: {e}"
            continue
        raise AssertionError(f"parse_amount({text!r}) should raise ValueError")

def test_new_data():
    """New amounts (different at every test run)."""
    import random
    rnd = random.Random(SEED)
    for _ in range(30):
        cents = rnd.randint(0, 9_999_999)
        whole, frac = divmod(cents, 100)
        text = rnd.choice(["€", "€ ", ""]) + f"{whole:,}".replace(",", rnd.choice([" ", "\\u00a0", ""])) + "," + f"{frac:02d}"
        assert parse_amount(text) == cents / 100, f"parse_amount({text!r})"
`,
      wrong: [`def parse_amount(text):\n    return float(text.replace(" ", "").replace(",", ".").strip("€"))\n`, `def parse_amount(text):\n    try:\n        return float(text.replace("\\u00a0", "").replace(" ", "").removeprefix("€").replace(",", "."))\n    except ValueError:\n        return 0.0\n`],
      hints: ["Clean first: text.replace(\" \", \"\") and the same for \"\\u00a0\"; text.removeprefix(\"€\").", "Replace the comma by a point only when there is exactly one comma and no point.", "try: return float(cleaned) — except ValueError: raise ValueError(f\"not an amount: {text!r}\")"],
      docs: [["raise", "raise ValueError('message') stops the function and tells the caller what went wrong."], ["Never hide an error", "Returning 0.0 for 'n/a' would silently lower every total: raising lets the report say which row is wrong."]],
      takeaway: "A wrong value that looks right (0.0) is worse than an error: refuse, and say why.",
      skill: "python.data-validation.write",
      objectives: { test_refuses: "python.exception-handling.write" },
    },
    {
      id: "py2.missing-keys",
      version: 1,
      kind: "debug",
      title: "KeyError and IndexError in a report",
      mobile: ["py-err-2", "py-4"],
      concepts: ["dictionaries", "lists", "reading-tracebacks"],
      goal: "Fix two crashes caused by data that is not always complete.",
      instructions: ["best_campaign(rows) should return the name of the campaign with the most conversions; rows may miss the conversions key (count it as 0), and an empty list should return None.", "Run the examples at the bottom: they crash. Fix the function, not the examples."],
      starter: `def best_campaign(rows):
    best = rows[0]
    for row in rows:
        if row["conversions"] > best["conversions"]:
            best = row
    return best["name"]


print(best_campaign([{"name": "A", "conversions": 3}, {"name": "B"}, {"name": "C", "conversions": 9}]))  # C
print(best_campaign([]))  # None
`,
      solution: `def best_campaign(rows):
    if not rows:
        return None
    best = rows[0]
    for row in rows:
        if row.get("conversions", 0) > best.get("conversions", 0):
            best = row
    return best["name"]


print(best_campaign([{"name": "A", "conversions": 3}, {"name": "B"}, {"name": "C", "conversions": 9}]))  # C
print(best_campaign([]))  # None
`,
      tests: `def test_missing_key():
    """A row without conversions counts as 0 (no KeyError)."""
    assert best_campaign([{"name": "A", "conversions": 3}, {"name": "B"}, {"name": "C", "conversions": 9}]) == "C"
    assert best_campaign([{"name": "X"}, {"name": "Y", "conversions": 1}]) == "Y"

def test_empty():
    """An empty list gives None (no IndexError)."""
    assert best_campaign([]) is None

def test_first_of_equals():
    """Ties keep the first campaign (the behaviour before the fix)."""
    assert best_campaign([{"name": "A", "conversions": 5}, {"name": "B", "conversions": 5}]) == "A"
`,
      wrong: [`def best_campaign(rows):\n    if not rows:\n        return None\n    return max(rows, key=lambda r: r["conversions"])["name"]\n`, `def best_campaign(rows):\n    best = None\n    for row in rows:\n        if best is None or row.get("conversions", 0) >= best.get("conversions", 0):\n            best = row\n    return best["name"] if best else None\n`],
      hints: ["The first crash is an IndexError: rows[0] on an empty list.", "row.get(\"conversions\", 0) reads the key or 0 when it is missing.", "Keep > (not >=) so that the first of equal campaigns stays the best."],
      docs: [["dict.get", "row.get('conversions', 0) never raises KeyError."], ["Guard", "if not rows: return None — an empty list is falsy."]],
      takeaway: "Fix the cause (missing data), not the symptom — and keep the behaviour that was right (ties).",
      skill: "python.dictionaries.debug",
      objectives: { test_empty: "python.lists.debug", test_first_of_equals: "python.testing-with-pytest.debug" },
    },
    {
      id: "py2.validate-row",
      version: 2,
      kind: "function",
      title: "Check a row before using it",
      mobile: ["py-err-4", "py-pratiques-1", "py-regex-1"],
      concepts: ["data-validation", "dictionaries", "dates-and-times"],
      goal: "List everything wrong with an input, instead of crashing on the first problem.",
      instructions: ["Write problems(row) for a campaign row (a dictionary of text values, as read by csv.DictReader). Return a list of messages, empty when the row is fine:", "\"missing <field>\" for each of date, channel, spend, conversions that is absent or blank; \"bad date\" if date is not a real YYYY-MM-DD date; \"bad spend\" if spend is not a number or is negative; \"bad conversions\" if conversions is not a whole number ≥ 0.", "A missing field gets no other message. The order of the messages does not matter."],
      starter: `from datetime import date


def problems(row):
    found = []
    ...
    return found


print(problems({"date": "2026-02-30", "channel": "Search", "spend": "-5", "conversions": "3"}))
# ['bad date', 'bad spend']
`,
      solution: `from datetime import date


def problems(row):
    found = []
    for field in ["date", "channel", "spend", "conversions"]:
        if not (row.get(field) or "").strip():
            found.append(f"missing {field}")
    if "missing date" not in found:
        try:
            date.fromisoformat(row["date"].strip())
            if len(row["date"].strip()) != 10:
                raise ValueError
        except ValueError:
            found.append("bad date")
    if "missing spend" not in found:
        try:
            if float(row["spend"]) < 0:
                found.append("bad spend")
        except ValueError:
            found.append("bad spend")
    if "missing conversions" not in found:
        text = row["conversions"].strip()
        if not text.isdigit():
            found.append("bad conversions")
    return found


print(problems({"date": "2026-02-30", "channel": "Search", "spend": "-5", "conversions": "3"}))
# ['bad date', 'bad spend']
`,
      tests: `def test_good_row():
    """A correct row has no problem."""
    assert problems({"date": "2026-03-01", "channel": "Search", "spend": "120.5", "conversions": "4"}) == []

def test_example():
    """30 February and a negative spend are both reported."""
    got = problems({"date": "2026-02-30", "channel": "Search", "spend": "-5", "conversions": "3"})
    assert sorted(got) == ["bad date", "bad spend"], f"expected 'bad date' and 'bad spend'; got {got}"

def test_missing():
    """Missing or blank fields are reported, without other messages about them."""
    got = problems({"date": "", "spend": "abc"})
    want = ["missing date", "missing channel", "bad spend", "missing conversions"]
    assert sorted(got) == sorted(want), f"expected {want}; got {got}"

def test_conversions():
    """Conversions must be a whole number ≥ 0: '2.5', '-1', 'two' are bad."""
    for bad in ["2.5", "-1", "two"]:
        assert problems({"date": "2026-03-01", "channel": "S", "spend": "1", "conversions": bad}) == ["bad conversions"], bad

def test_new_data():
    """New rows (different at every test run)."""
    import random, datetime
    rnd = random.Random(SEED)
    for _ in range(30):
        y, m, d = 2026, rnd.randint(1, 12), rnd.randint(1, 31)
        try:
            datetime.date(y, m, d); good_date = True
        except ValueError:
            good_date = False
        spend = rnd.choice(["12.5", "0", "-3", "x", "1e3"])
        conv = rnd.choice(["0", "7", "-2", "3.0"])
        row = {"date": f"{y}-{m:02d}-{d:02d}", "channel": "C", "spend": spend, "conversions": conv}
        exp = ([] if good_date else ["bad date"]) + (["bad spend"] if spend in ("-3", "x") else []) + ([] if conv in ("0", "7") else ["bad conversions"])
        assert sorted(problems(row)) == sorted(exp), f"{row} → expected {exp}, got {problems(row)}"
`,
      wrong: [`def problems(row):\n    found = []\n    for f in ["date", "channel", "spend", "conversions"]:\n        if f not in row:\n            found.append(f"missing {f}")\n    return found\n`],
      hints: ["(row.get(field) or \"\").strip() is empty when the field is absent, None or blank.", "date.fromisoformat(\"2026-02-30\") raises ValueError: catch it to add \"bad date\".", "For conversions, text.isdigit() is True only for whole numbers without a sign."],
      docs: [["date.fromisoformat", "date.fromisoformat('2026-03-01') → a date; an impossible date raises ValueError."], ["Collect, don't stop", "Appending messages to a list lets one pass report every problem of a row."]],
      takeaway: "Validation that reports every problem at once saves a round trip with whoever produced the file.",
      skill: "python.data-validation.write",
    },
    {
      id: "py2.handle-errors",
      version: 2,
      kind: "function",
      title: "Keep going, and say what failed",
      mobile: ["py-err-4", "py-3"],
      concepts: ["exception-handling", "functions"],
      goal: "Raise errors where they happen and handle them where you can decide what to do.",
      instructions: ["cpa(spend, conversions) must raise ValueError(\"no conversions\") when conversions is 0 and ValueError(\"negative spend\") when spend < 0; otherwise return spend / conversions rounded to 2 decimals.", "cpa_report(rows) takes (name, spend, conversions) tuples and returns (results, errors): results maps name → CPA for the rows that worked; errors maps name → the error message for the others. One bad row must not stop the report.", "When both are wrong, either message is accepted."],
      starter: `def cpa(spend, conversions):
    return round(spend / conversions, 2)


def cpa_report(rows):
    results, errors = {}, {}
    for name, spend, conversions in rows:
        results[name] = cpa(spend, conversions)
    return results, errors


print(cpa_report([("A", 100, 4), ("B", 50, 0), ("C", -1, 2)]))
`,
      solution: `def cpa(spend, conversions):
    if spend < 0:
        raise ValueError("negative spend")
    if conversions == 0:
        raise ValueError("no conversions")
    return round(spend / conversions, 2)


def cpa_report(rows):
    results, errors = {}, {}
    for name, spend, conversions in rows:
        try:
            results[name] = cpa(spend, conversions)
        except ValueError as e:
            errors[name] = str(e)
    return results, errors


print(cpa_report([("A", 100, 4), ("B", 50, 0), ("C", -1, 2)]))
`,
      tests: `def test_cpa_raises():
    """cpa raises ValueError with a clear message for 0 conversions and a negative spend."""
    for args, msg in [((50, 0), "no conversions"), ((-1, 2), "negative spend")]:
        try:
            cpa(*args)
        except ValueError as e:
            assert str(e) == msg, f"cpa{args}: message {str(e)!r}, expected {msg!r}"
            continue
        except ZeroDivisionError:
            raise AssertionError(f"cpa{args} raised ZeroDivisionError: check conversions == 0 before dividing")
        raise AssertionError(f"cpa{args} should raise ValueError")

def test_report_keeps_going():
    """One bad row does not stop the report; each error is kept with its row."""
    results, errors = cpa_report([("A", 100, 4), ("B", 50, 0), ("C", -1, 2)])
    assert results == {"A": 25.0}, results
    assert errors == {"B": "no conversions", "C": "negative spend"}, errors

def test_new_data():
    """New rows (different at every test run)."""
    import random
    rnd = random.Random(SEED)
    rows = [(f"c{i}", rnd.choice([-5, 0, rnd.randint(1, 900)]), rnd.choice([0, rnd.randint(1, 40)])) for i in range(30)]
    results, errors = cpa_report(rows)
    for n, s, c in rows:
        why = (["negative spend"] if s < 0 else []) + (["no conversions"] if c == 0 else [])
        if why:
            assert errors.get(n) in why, f"row {(n, s, c)}: errors should have {' or '.join(map(repr, why))}; got {errors.get(n)!r}"
        else:
            assert results.get(n) == round(s / c, 2), f"row {(n, s, c)}: results should have {round(s / c, 2)}; got {results.get(n)!r}"
`,
      wrong: [`def cpa(spend, conversions):\n    if spend < 0 or conversions == 0:\n        return None\n    return round(spend / conversions, 2)\n\ndef cpa_report(rows):\n    return {n: cpa(s, c) for n, s, c in rows}, {}\n`, `def cpa(spend, conversions):\n    if spend < 0:\n        raise ValueError("negative spend")\n    if conversions == 0:\n        raise ValueError("no conversions")\n    return round(spend / conversions, 2)\n\ndef cpa_report(rows):\n    results, errors = {}, {}\n    try:\n        for name, spend, conversions in rows:\n            results[name] = cpa(spend, conversions)\n    except ValueError as e:\n        errors["report"] = str(e)\n    return results, errors\n`],
      hints: ["In cpa, test the two bad cases first and raise ValueError(\"…\").", "In cpa_report, put try / except around the call for one row — inside the loop, so the loop continues.", "except ValueError as e: errors[name] = str(e)"],
      docs: [["try / except", "try: … except ValueError as e: … — e holds the error; str(e) its message."], ["Where to catch", "Raise where the problem is detected; catch where you can decide what to do (here: the report)."]],
      takeaway: "A report that skips bad rows silently hides problems; one that lists them can be trusted.",
      skill: "python.exception-handling.write",
    },
    {
      id: "py2.ai-explain",
      version: 1,
      kind: "questions",
      title: "Audit: the list that remembers",
      mobile: ["py-audit-1", "py-advanced-1"],
      concepts: ["reviewing-generated-code", "functions"],
      goal: "Explain a bug in code written by an AI assistant before fixing it.",
      instructions: ["An AI assistant wrote this helper for a newsletter export. It passed its first test. Answer before running anything."],
      code: `def add_subscriber(email, subscribers=[]):
    if email not in subscribers:
        subscribers.append(email)
    return subscribers

march = add_subscriber("lea@example.com")
april = add_subscriber("sam@example.com")
print(april)`,
      questions: [
        { id: "q_output", prompt: "What does print(april) show?", options: ["['sam@example.com']", "['lea@example.com', 'sam@example.com']", "[]", "An error"], answer: 1, explain: "The default list is created once, when def runs, and shared by every call that does not pass a list.", skill: "python.reviewing-generated-code.read" },
        { id: "q_cause", prompt: "Why?", options: ["append returns a new list", "The default value [] is created once and reused across calls", "Emails are compared without lower case", "march and april are the same variable name"], answer: 1, explain: "A mutable default argument keeps its changes between calls (mobile: py-advanced-1, Mutable default argument).", skill: "python.reviewing-generated-code.debug" },
        { id: "q_fix", prompt: "Which fix is right?", options: ["def add_subscriber(email, subscribers=None): then subscribers = [] if subscribers is None else subscribers", "Call subscribers.clear() at the start of the function", "Use a tuple () as default", "Return a copy with subscribers[:] at the end"], answer: 0, explain: "None as default, and a new list inside the function when nothing is passed. clear() would also empty a list the caller passed on purpose.", skill: "python.reviewing-generated-code.debug" },
      ],
      hints: ["When is the default value [] created: at each call, or once?", "Run it in your head twice: what does the list contain after the first call?", "The usual fix uses None as the default."],
      docs: [["Default arguments", "Evaluated once, when def runs. A list or dict default is shared by all calls."]],
      takeaway: "Code that passes one test can still be wrong: AI-written code needs the same review as any other.",
    },
    {
      id: "py2.ai-fix",
      version: 1,
      kind: "debug",
      title: "Audit: fix the AI's deduplication",
      mobile: ["py-audit-1", "py-5", "py-concepts-1"],
      concepts: ["reviewing-generated-code", "string-methods", "tuples-and-sets"],
      goal: "Find and fix two bugs in generated code, keeping what already works.",
      instructions: ["The assistant's unique_emails(emails, seen=set()) should return the emails without duplicates, in order. Duplicates differ only by case or spaces (\" Lea@Example.com\" = \"lea@example.com\"); keep the first form as written, trimmed.", "It has two bugs. The examples show one of them; the tests will show the other."],
      starter: `def unique_emails(emails, seen=set()):
    out = []
    for e in emails:
        if e not in seen:
            seen.add(e)
            out.append(e.strip())
    return out


print(unique_emails(["lea@example.com", " Lea@Example.com", "sam@example.com"]))
# ['lea@example.com', 'sam@example.com']
print(unique_emails(["lea@example.com"]))
# ['lea@example.com']
`,
      solution: `def unique_emails(emails, seen=None):
    seen = set() if seen is None else seen
    out = []
    for e in emails:
        key = e.strip().lower()
        if key not in seen:
            seen.add(key)
            out.append(e.strip())
    return out


print(unique_emails(["lea@example.com", " Lea@Example.com", "sam@example.com"]))
# ['lea@example.com', 'sam@example.com']
print(unique_emails(["lea@example.com"]))
# ['lea@example.com']
`,
      tests: `def test_case_and_spaces():
    """' Lea@Example.com' is a duplicate of 'lea@example.com'; the first form is kept, trimmed."""
    assert unique_emails(["lea@example.com", " Lea@Example.com", "sam@example.com"]) == ["lea@example.com", "sam@example.com"]
    assert unique_emails([" Sam@Example.com ", "sam@example.com"]) == ["Sam@Example.com"]

def test_independent_calls():
    """Two separate calls do not share memory."""
    unique_emails(["lea@example.com"])
    assert unique_emails(["lea@example.com"]) == ["lea@example.com"], "the second call forgot nothing: the default set is shared between calls"

def test_new_data():
    """New lists (different at every test run)."""
    import random
    rnd = random.Random(SEED)
    for _ in range(20):
        base = [rnd.choice(["a", "b", "c", "d"]) + "@x.org" for _ in range(rnd.randint(1, 8))]
        emails = [rnd.choice(["", " ", "  "]) + (e.upper() if rnd.random() < 0.3 else e) + rnd.choice(["", " "]) for e in base]
        out, seen = [], set()
        for e in emails:
            if e.strip().lower() not in seen:
                seen.add(e.strip().lower()); out.append(e.strip())
        assert unique_emails(emails) == out, emails
`,
      wrong: [`def unique_emails(emails, seen=set()):\n    out = []\n    for e in emails:\n        key = e.strip().lower()\n        if key not in seen:\n            seen.add(key)\n            out.append(e.strip())\n    return out\n`, `def unique_emails(emails, seen=None):\n    seen = set() if seen is None else seen\n    out = []\n    for e in emails:\n        if e not in seen:\n            seen.add(e)\n            out.append(e.strip())\n    return out\n`],
      hints: ["Run the two examples: the second call returns [] — why?", "Compare emails on a normalised key: e.strip().lower().", "seen=None as default, then seen = set() if seen is None else seen."],
      docs: [["Sets", "x in a_set is fast; a_set.add(x) adds once."], ["Review AI code", "Read the defaults, the comparisons and what happens on the second call."]],
      takeaway: "The visible example showed one bug; only a second call revealed the other — test more than the happy path.",
      skill: "python.reviewing-generated-code.debug",
      objectives: { test_case_and_spaces: "python.string-methods.debug" },
    },
    {
      id: "py2.tests-cpa",
      version: 1,
      kind: "tests",
      title: "Write tests that catch bugs",
      mobile: ["py-test-1", "py-pratiques-1"],
      concepts: ["testing-with-pytest"],
      goal: "Write your own tests, and check that they would catch real mistakes.",
      instructions: ["cpa(spend, conversions) is given and correct: spend ÷ conversions rounded to 2 decimals, or None when conversions is 0.", "Below it, write at least three test functions (names starting with test_, using assert). Your tests must pass on this cpa — and fail on three faulty versions we keep hidden: think about what someone could get wrong.", "Do not change cpa."],
      starter: `def cpa(spend, conversions):
    if conversions == 0:
        return None
    return round(spend / conversions, 2)


def test_simple():
    assert cpa(100, 4) == 25.0


# Add more tests here.
`,
      solution: `def cpa(spend, conversions):
    if conversions == 0:
        return None
    return round(spend / conversions, 2)


def test_simple():
    assert cpa(100, 4) == 25.0


def test_zero_conversions():
    assert cpa(50, 0) is None


def test_rounding():
    assert cpa(100, 3) == 33.33


def test_direction():
    assert cpa(10, 40) == 0.25
`,
      tests: `${MUTATION_CHECKER}
CORRECT = '''
def cpa(spend, conversions):
    if conversions == 0:
        return None
    return round(spend / conversions, 2)
'''

def test_you_wrote_tests():
    """You wrote at least three tests (functions named test_…)."""
    assert len(LEARNER_TESTS) >= 3, f"found {len(LEARNER_TESTS)} test function(s): write at least three"

def test_pass_on_correct_code():
    """Your tests pass on the correct cpa."""
    n = _run_learner_tests(CORRECT)
    assert n == 0, f"{n} of your tests fail on the correct code: a test must describe the right behaviour"

def test_catch_no_zero_guard():
    """A version that forgets the zero-conversions case is caught."""
    assert _run_learner_tests("def cpa(spend, conversions):\\n    return round(spend / conversions, 2)\\n") > 0, "no test fails when the zero case is forgotten"

def test_catch_rounding():
    """A version that rounds to 1 decimal is caught."""
    assert _run_learner_tests("def cpa(spend, conversions):\\n    if conversions == 0:\\n        return None\\n    return round(spend / conversions, 1)\\n") > 0, "no test checks the rounding (try an amount that needs 2 decimals)"

def test_catch_inverted():
    """A version that divides the wrong way round is caught."""
    assert _run_learner_tests("def cpa(spend, conversions):\\n    if conversions == 0:\\n        return None\\n    return round(conversions / spend, 2)\\n") > 0, "no test would notice conversions ÷ spend"
`,
      wrong: [`def cpa(spend, conversions):\n    if conversions == 0:\n        return None\n    return round(spend / conversions, 2)\n\ndef test_a():\n    assert cpa(100, 4) == 25.0\n\ndef test_b():\n    assert cpa(200, 8) == 25.0\n\ndef test_c():\n    assert cpa(1, 1) == 1.0\n`, `def cpa(spend, conversions):\n    if conversions == 0:\n        return None\n    return round(spend / conversions, 2)\n\ndef test_a():\n    assert cpa(100, 3) == 33.3\n\ndef test_b():\n    assert cpa(50, 0) is None\n\ndef test_c():\n    assert cpa(10, 40) == 0.25\n`],
      hints: ["Good tests aim at the places where code is usually wrong: edge cases, rounding, the order of a division.", "test_simple uses 100 ÷ 4: the answer is the same with 1 or 2 decimals. Pick numbers where rounding shows.", "Ideas: cpa(50, 0) is None; cpa(100, 3) == 33.33; cpa(10, 40) == 0.25."],
      docs: [["A test", "def test_something():\\n    assert cpa(100, 3) == 33.33 — it passes silently or fails with AssertionError."], ["pytest", "On your computer, pytest finds these test_ functions in a test_*.py file and runs them. In the browser, Academy runs them the same way, without pytest."]],
      takeaway: "A test is only useful if it can fail: aim it at the mistakes people actually make.",
      skill: "python.testing-with-pytest.test",
    },
    {
      id: "py2.tests-utm",
      version: 1,
      kind: "tests",
      title: "Tests for the UTM cleaner's rules",
      mobile: ["py-test-1", "py-regex-1"],
      concepts: ["testing-with-pytest", "string-methods"],
      goal: "Protect a rule of your own project with tests that catch broken versions.",
      instructions: ["normalise_value from your UTM cleaner is given. Write tests (at least three) that pass on it and catch four faulty versions: one that does not lower-case, one that does not collapse repeated _, one that does not trim, one that leaves _ at the edges.", "Do not change normalise_value."],
      starter: `import re


def normalise_value(value):
    value = value.strip().lower()
    value = re.sub(r"\\s+", "_", value)
    value = re.sub(r"_+", "_", value)
    return value.strip("_")


# Write your tests here.
`,
      solution: `import re


def normalise_value(value):
    value = value.strip().lower()
    value = re.sub(r"\\s+", "_", value)
    value = re.sub(r"_+", "_", value)
    return value.strip("_")


def test_lower_and_spaces():
    assert normalise_value("Spring Sale") == "spring_sale"


def test_trim_and_collapse():
    assert normalise_value("  brand__terms ") == "brand_terms"


def test_edges():
    assert normalise_value("_reels_") == "reels"
`,
      tests: `${MUTATION_CHECKER}
import re as _re
BASE = '''
import re
def normalise_value(value):
    value = value.strip().lower()
    value = re.sub(r"\\\\s+", "_", value)
    value = re.sub(r"_+", "_", value)
    return value.strip("_")
'''

def test_you_wrote_tests():
    """You wrote at least three tests."""
    assert len(LEARNER_TESTS) >= 3, f"found {len(LEARNER_TESTS)}"

def test_pass_on_correct_code():
    """Your tests pass on the real rule."""
    assert _run_learner_tests(BASE) == 0, "some of your tests fail on the correct normalise_value"

def test_catch_no_lower():
    """A version that keeps capitals is caught."""
    assert _run_learner_tests(BASE.replace(".strip().lower()", ".strip()")) > 0

def test_catch_no_collapse():
    """A version that keeps repeated _ is caught."""
    assert _run_learner_tests(BASE.replace('value = re.sub(r"_+", "_", value)', "pass")) > 0

def test_catch_no_trim():
    """A version that keeps spaces at both ends (turned into _ inside) is caught."""
    assert _run_learner_tests(BASE.replace('value.strip().lower()', 'value.lower()').replace('return value.strip("_")', 'return value')) > 0

def test_catch_edges():
    """A version that leaves _ at the edges is caught."""
    assert _run_learner_tests(BASE.replace('return value.strip("_")', 'return value')) > 0
`,
      wrong: [`import re\n\ndef normalise_value(value):\n    value = value.strip().lower()\n    value = re.sub(r"\\s+", "_", value)\n    value = re.sub(r"_+", "_", value)\n    return value.strip("_")\n\ndef test_a():\n    assert normalise_value("spring") == "spring"\n\ndef test_b():\n    assert normalise_value("a b") == "a_b"\n\ndef test_c():\n    assert normalise_value("x") == "x"\n`],
      hints: ["One test per rule is a good start: capitals, spaces inside, repeated _, spaces and _ at the edges.", "Choose inputs that break exactly one rule at a time, so a failing test tells you which rule broke.", "Examples: \"Spring Sale\" → \"spring_sale\"; \"brand__terms\" → \"brand_terms\"; \"_reels_\" → \"reels\"; \"  x \" → \"x\"."],
      docs: [["One rule, one test", "Small tests that each check one rule explain themselves when they fail."]],
      takeaway: "Tests written against the rules let you change the code later without fear.",
      skill: "python.testing-with-pytest.test",
    },
    {
      id: "py2.regression",
      version: 1,
      kind: "regression",
      title: "Add a rule without breaking the others",
      mobile: ["py-test-1", "py-start-3"],
      concepts: ["conditionals", "testing-with-pytest"],
      goal: "Change working code for a new need, and prove the old behaviour still holds.",
      instructions: ["roas_action from Module 0 is given, with its tests passing. New rule from the team: a campaign that has run for fewer than 7 days is \"learning\", whatever its ROAS — except that no spend is still \"no spend\".", "Add a days parameter with a default of 30 (so existing calls keep working), implement the rule, and run the tests: the old ones must still pass."],
      starter: `def roas_action(revenue, spend):
    if spend == 0:
        return "no spend"
    roas = revenue / spend
    if roas >= 4:
        return "scale"
    elif roas >= 2:
        return "keep"
    else:
        return "cut"


print(roas_action(4000, 1000))           # scale
print(roas_action(4000, 1000, days=3))   # learning
`,
      solution: `def roas_action(revenue, spend, days=30):
    if spend == 0:
        return "no spend"
    if days < 7:
        return "learning"
    roas = revenue / spend
    if roas >= 4:
        return "scale"
    elif roas >= 2:
        return "keep"
    else:
        return "cut"


print(roas_action(4000, 1000))           # scale
print(roas_action(4000, 1000, days=3))   # learning
`,
      tests: `def test_old_behaviour():
    """Existing calls (without days) behave exactly as before."""
    for args, exp in [((4000, 1000), "scale"), ((2500, 1000), "keep"), ((2000, 1000), "keep"), ((1999, 1000), "cut"), ((500, 0), "no spend")]:
        assert roas_action(*args) == exp, f"roas_action{args} should still be {exp!r}; got {roas_action(*args)!r}"

def test_learning():
    """Fewer than 7 days → learning; exactly 7 days → the usual rule."""
    assert roas_action(4000, 1000, days=3) == "learning"
    assert roas_action(100, 1000, days=6) == "learning"
    assert roas_action(4000, 1000, days=7) == "scale"

def test_no_spend_first():
    """No spend stays "no spend", even when learning."""
    assert roas_action(0, 0, days=2) == "no spend"

def test_old_behaviour_new_data():
    """The old rule on new campaigns (different at every test run)."""
    import random
    rnd = random.Random(SEED)
    for _ in range(30):
        spend = rnd.randint(1, 5000); revenue = rnd.randint(0, 30000)
        r = revenue / spend
        exp = "scale" if r >= 4 else "keep" if r >= 2 else "cut"
        assert roas_action(revenue, spend) == exp and roas_action(revenue, spend, days=rnd.randint(7, 90)) == exp
`,
      wrong: [`def roas_action(revenue, spend, days):\n    if spend == 0:\n        return "no spend"\n    if days < 7:\n        return "learning"\n    roas = revenue / spend\n    return "scale" if roas >= 4 else "keep" if roas >= 2 else "cut"\n`, `def roas_action(revenue, spend, days=30):\n    if days <= 7:\n        return "learning"\n    if spend == 0:\n        return "no spend"\n    roas = revenue / spend\n    return "scale" if roas >= 4 else "keep" if roas >= 2 else "cut"\n`],
      hints: ["A default value (days=30) keeps every existing call valid.", "Order matters: no spend first, then learning, then the ROAS rule.", "Fewer than 7 is days < 7 (exactly 7 is not learning)."],
      docs: [["Default parameters", "def f(a, b, days=30): callers may omit days."], ["Regression", "A regression is behaviour that used to work and breaks after a change; old tests catch it."]],
      takeaway: "Keep the old tests when you change code: they are the cheapest proof you broke nothing.",
      skill: "python.conditionals.write",
      objectives: { test_old_behaviour: "python.testing-with-pytest.debug", test_old_behaviour_new_data: "python.testing-with-pytest.debug" },
    },
    {
      id: "py2.utm-aliases",
      version: 1,
      kind: "regression",
      title: "Improve the UTM cleaner safely",
      mobile: ["py-test-1", "py-4", "py-case-1"],
      concepts: ["dictionaries", "testing-with-pytest", "urls-and-tracking-parameters"],
      goal: "Add a feature to your own project and keep every earlier test green.",
      instructions: ["The marketing team writes sources inconsistently: fb, ig, adwords. Add SOURCE_ALIASES = {\"fb\": \"facebook\", \"ig\": \"instagram\", \"adwords\": \"google\"} and apply it to utm_source only, after normalisation — in both extract_utm and clean_url.", "Every rule that worked before must still work: the tests include the project's earlier ones."],
      starter: UTM_SCRIPT,
      solution: UTM_SCRIPT.replace(
        'REQUIRED = ["utm_source", "utm_medium", "utm_campaign"]\n',
        'REQUIRED = ["utm_source", "utm_medium", "utm_campaign"]\nSOURCE_ALIASES = {"fb": "facebook", "ig": "instagram", "adwords": "google"}\n\n\ndef clean_value(name, value):\n    """normalise_value, plus the source aliases for utm_source."""\n    value = normalise_value(value)\n    return SOURCE_ALIASES.get(value, value) if name == "utm_source" else value\n',
      ).replace("utm[name] = normalise_value(unquote_plus(value))", "utm[name] = clean_value(name, unquote_plus(value))").replace("quote(normalise_value(unquote_plus(value)), safe='-_.~')", "quote(clean_value(name, unquote_plus(value)), safe='-_.~')"),
      files: { "urls.csv": "url\nhttps://shop.example.com/?utm_source=FB&utm_medium=paid_social&utm_campaign=spring\n" },
      argv: ["/data/urls.csv", "/data/report.csv"],
      tests: `def test_aliases():
    """fb, ig and adwords become facebook, instagram and google in utm_source."""
    assert extract_utm("https://a.example/?utm_source=FB&utm_medium=x&utm_campaign=y")[0]["utm_source"] == "facebook"
    assert clean_url("https://a.example/?utm_source=ig&utm_medium=x&utm_campaign=y") == "https://a.example/?utm_source=instagram&utm_medium=x&utm_campaign=y"
    assert clean_url("https://a.example/?utm_source=AdWords") == "https://a.example/?utm_source=google"

def test_only_utm_source():
    """The aliases apply to utm_source only (utm_medium=fb stays fb)."""
    assert extract_utm("https://a.example/?utm_source=x&utm_medium=fb&utm_campaign=y")[0]["utm_medium"] == "fb"

def test_earlier_rules_still_hold():
    """Earlier tests of the project: other parameters untouched, duplicates, invalid URLs, statuses."""
    url = "https://shop.example.com/p/42?ref=abc%2Fdef&utm_source=Google&tags=a,b&q=a+b&home=%7Euser&UTM_Medium=CPC#reviews"
    assert clean_url(url) == "https://shop.example.com/p/42?ref=abc%2Fdef&utm_source=google&tags=a,b&q=a+b&home=%7Euser&utm_medium=cpc#reviews"
    assert clean_url("https://a.example/?utm_source=A&utm_source=B") == "https://a.example/?utm_source=a"
    assert extract_utm("https://a.example/p?utm_source=x&utm_source=y")[1] == ["duplicate utm_source", "missing utm_medium", "missing utm_campaign"]
    assert check("shop.example.com/?utm_source=x")[1] == "invalid"
    assert normalise_value("  Spring  Sale ") == "spring_sale"
`,
      wrong: [UTM_SCRIPT.replace("def normalise_value(value):\n", 'SOURCE_ALIASES = {"fb": "facebook", "ig": "instagram", "adwords": "google"}\n\n\ndef normalise_value(value):\n').replace('    return value.strip("_")\n', '    value = value.strip("_")\n    return SOURCE_ALIASES.get(value, value)\n')],
      hints: ["Applying the alias inside normalise_value would also change utm_medium=fb: keep it separate.", "A small helper clean_value(name, value) can apply normalise_value, then the alias when name == \"utm_source\".", "Use the helper where extract_utm and clean_url called normalise_value on a UTM value."],
      docs: [["Dictionary lookup with a default", "SOURCE_ALIASES.get(value, value) returns the alias, or the value itself."]],
      takeaway: "The earlier tests caught the tempting shortcut (aliasing every UTM value): that is what tests are for.",
      skill: "python.dictionaries.write",
      objectives: { test_earlier_rules_still_hold: "python.testing-with-pytest.debug", test_only_utm_source: "python.urls-and-tracking-parameters.write" },
    },
  ],
};
