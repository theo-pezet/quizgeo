// Module 0 — From reading to writing. Twelve exercises that turn what the
// mobile app teaches by reading code into writing it, on marketing tasks.
// Every exercise names the mobile units it builds on (ids from
// curriculum/inventory/mobile-python.json) and the concepts of
// curriculum/python.json. Tests are Python (harness: python-runner/harness.py);
// tests using SEED draw new data at every test run. The content test runs
// each solution (must pass), each starter and each listed wrong answer
// (must fail) in real Pyodide.

export const MODULE0 = {
  id: "reading-to-writing",
  title: "From reading to writing",
  summary: "Variables, types, operations, conditions, loops, functions, lists and dictionaries — written, run and tested on marketing tasks.",
  recap: "Never written code? The first eleven activities start from zero, one idea at a time. After them: on mobile you read code and predicted what it prints (Getting started and Structures). Here you write it: a blank line is harder than a multiple choice, and that is the point.",
  exercises: [
    {
      id: "py0.ctr",
      version: 1,
      kind: "guided",
      title: "Click-through rate",
      mobile: ["py-start-2", "py-2", "py-8"],
      concepts: ["variables-and-types", "arithmetic-operators", "python-programs"],
      goal: "Store figures in variables, compute a rate, print it.",
      instructions: ["An ad was shown 12,500 times and clicked 340 times.", "Replace the ... with the click-through rate in %: clicks ÷ impressions × 100. Run your code, then run the tests."],
      starter: `impressions = 12500
clicks = 340

# Click-through rate in %: clicks ÷ impressions × 100
ctr = ...

ctr = round(ctr, 2)
print("CTR:", ctr, "%")
`,
      solution: `impressions = 12500
clicks = 340

# Click-through rate in %: clicks ÷ impressions × 100
ctr = clicks / impressions * 100

ctr = round(ctr, 2)
print("CTR:", ctr, "%")
`,
      tests: `def test_ctr_value():
    """ctr holds the click-through rate in % (2.72)."""
    assert "ctr" in globals(), "Create a variable named ctr."
    assert isinstance(ctr, (int, float)), f"ctr should be a number; it is {type(ctr).__name__}."
    assert ctr != 0.03, "0.03 is the rate as a fraction: multiply by 100 to get a percentage."
    assert ctr == 2.72, f"ctr should be 2.72; it is {ctr}."

def test_printed():
    """The program prints the CTR."""
    assert "2.72" in OUTPUT, "Print the CTR with print()."
`,
      wrong: [`impressions = 12500\nclicks = 340\nctr = round(clicks / impressions, 2)\nprint(ctr)\n`],
      hints: ["A percentage is a fraction multiplied by 100.", "Use the variable names, not the numbers: clicks / impressions * 100.", "ctr = clicks / impressions * 100"],
      docs: [["Arithmetic", "+ − * / work as on a calculator; / always gives a decimal number (float)."], ["round(x, 2)", "Rounds x to 2 decimals."]],
      takeaway: "Naming values (impressions, clicks) makes a formula readable and reusable with other figures.",
    },
    {
      id: "py0.text-to-numbers",
      version: 1,
      kind: "guided",
      title: "Numbers that arrive as text",
      mobile: ["py-start-2", "py-2", "py-err-2"],
      concepts: ["variables-and-types", "arithmetic-operators"],
      goal: "Convert text to numbers before calculating.",
      instructions: ["Values read from a CSV file or a form are text (str), even when they look like numbers.", "Convert spend to a decimal number and conversions to a whole number, then compute the cost per acquisition (CPA)."],
      starter: `spend_text = "1200.50"     # text read from a file
conversions_text = "48"

spend = spend_text            # convert to a decimal number (float)
conversions = conversions_text  # convert to a whole number (int)

cpa = round(spend / conversions, 2)
print(f"CPA: €{cpa}")
`,
      solution: `spend_text = "1200.50"     # text read from a file
conversions_text = "48"

spend = float(spend_text)
conversions = int(conversions_text)

cpa = round(spend / conversions, 2)
print(f"CPA: €{cpa}")
`,
      tests: `def test_types():
    """spend is a float and conversions an int."""
    assert isinstance(spend, float), f"spend should be a float; it is {type(spend).__name__}. Use float()."
    assert isinstance(conversions, int) and not isinstance(conversions, bool), f"conversions should be an int; it is {type(conversions).__name__}. Use int()."

def test_cpa():
    """cpa is 1,200.50 ÷ 48, rounded to 2 decimals (25.01)."""
    assert cpa == 25.01, f"cpa should be 25.01; it is {cpa}."

def test_printed():
    """The program prints the CPA in euros."""
    assert "CPA: €25.01" in OUTPUT, "Print the line CPA: €25.01 (the f-string is already written)."
`,
      wrong: [`spend = float("1200.50")\nconversions = float("48")\ncpa = round(spend / conversions, 2)\nprint(f"CPA: €{cpa}")\n`],
      hints: ["Running the starter fails with a TypeError: Python cannot divide text by text.", "float() turns text into a decimal number; int() into a whole number.", "spend = float(spend_text) and conversions = int(conversions_text)"],
      docs: [["Types", "type(x) tells you what x is: str (text), int (whole number), float (decimal number)."], ["Conversion", "int('48') → 48, float('1200.50') → 1200.5. int('12.5') fails: use float()."]],
      takeaway: "Data from files is text until you convert it. Many reporting bugs start there.",
    },
    {
      id: "py0.pacing",
      version: 1,
      kind: "function",
      title: "Budget pacing",
      mobile: ["py-8", "py-start-5", "py-3"],
      concepts: ["arithmetic-operators", "functions"],
      goal: "Use whole-number division, remainder and a function that returns several values.",
      instructions: ["A campaign runs for a number of days with a total budget.", "Complete pacing(budget, days): it returns the number of full weeks, the extra days after those weeks, and the daily budget rounded to 2 decimals.", "Example: pacing(1000, 30) returns (4, 2, 33.33)."],
      starter: `def pacing(budget, days):
    weeks = 0        # full weeks in days
    extra_days = 0   # days left after the full weeks
    daily = 0        # budget per day, 2 decimals
    return weeks, extra_days, daily


print(pacing(1000, 30))
`,
      solution: `def pacing(budget, days):
    weeks = days // 7
    extra_days = days % 7
    daily = round(budget / days, 2)
    return weeks, extra_days, daily


print(pacing(1000, 30))
`,
      tests: `def test_example():
    """pacing(1000, 30) returns (4, 2, 33.33)."""
    assert pacing(1000, 30) == (4, 2, 33.33), f"got {pacing(1000, 30)}"

def test_exact_weeks():
    """14 days are 2 full weeks and 0 extra days."""
    weeks, extra, daily = pacing(700, 14)
    assert (weeks, extra) == (2, 0), f"got {weeks} weeks and {extra} extra days"
    assert daily == 50.0, f"daily should be 50.0; got {daily}"

def test_new_data():
    """New budgets and durations (different at every test run)."""
    import random
    rnd = random.Random(SEED)
    for _ in range(20):
        budget, days = rnd.randint(100, 50000), rnd.randint(1, 120)
        expected = (days // 7, days % 7, round(budget / days, 2))
        assert pacing(budget, days) == expected, f"pacing({budget}, {days}) should be {expected}; got {pacing(budget, days)}"
`,
      wrong: [`def pacing(budget, days):\n    return days / 7, days % 7, round(budget / days, 2)\n`, `def pacing(budget, days):\n    print(days // 7, days % 7, round(budget / days, 2))\n`],
      hints: ["// divides and keeps the whole part; % gives the remainder.", "30 // 7 is 4 and 30 % 7 is 2.", "weeks = days // 7, extra_days = days % 7, daily = round(budget / days, 2)"],
      docs: [["// and %", "17 // 5 → 3 (whole part), 17 % 5 → 2 (remainder)."], ["return a, b, c", "Returns three values together (a tuple)."]],
      takeaway: "// and % answer \"how many full…, and how many left?\" — a frequent planning question.",
    },
    {
      id: "py0.roas-action",
      version: 1,
      kind: "function",
      title: "Scale, keep or cut",
      mobile: ["py-start-3", "py-3"],
      concepts: ["conditionals", "comparisons-and-logic", "functions"],
      goal: "Turn a rule into if / elif / else, including its limits.",
      instructions: ["The team's rule for a campaign, using ROAS = revenue ÷ spend:", "ROAS of 4 or more → \"scale\"; from 2 up to (but not including) 4 → \"keep\"; below 2 → \"cut\". With no spend at all → \"no spend\".", "Write roas_action(revenue, spend) that returns the right word."],
      starter: `def roas_action(revenue, spend):
    ...


print(roas_action(4000, 1000))   # scale
print(roas_action(1500, 1000))   # cut
`,
      solution: `def roas_action(revenue, spend):
    if spend == 0:
        return "no spend"
    roas = revenue / spend
    if roas >= 4:
        return "scale"
    elif roas >= 2:
        return "keep"
    else:
        return "cut"


print(roas_action(4000, 1000))   # scale
print(roas_action(1500, 1000))   # cut
`,
      tests: `def test_examples():
    """4,000 on 1,000 → scale; 2,500 on 1,000 → keep; 1,500 on 1,000 → cut."""
    assert roas_action(4000, 1000) == "scale", f"ROAS 4.0 → {roas_action(4000, 1000)!r}"
    assert roas_action(2500, 1000) == "keep", f"ROAS 2.5 → {roas_action(2500, 1000)!r}"
    assert roas_action(1500, 1000) == "cut", f"ROAS 1.5 → {roas_action(1500, 1000)!r}"

def test_limits():
    """The limits: exactly 2 is keep, just under 2 is cut."""
    assert roas_action(2000, 1000) == "keep", f"ROAS exactly 2 should be keep; got {roas_action(2000, 1000)!r}"
    assert roas_action(1999, 1000) == "cut", f"ROAS 1.999 should be cut; got {roas_action(1999, 1000)!r}"

def test_no_spend():
    """No spend: "no spend", and no division by zero."""
    assert roas_action(500, 0) == "no spend", f"got {roas_action(500, 0)!r}"

def test_new_data():
    """New campaigns (different at every test run)."""
    import random
    rnd = random.Random(SEED)
    for _ in range(30):
        spend = rnd.randint(1, 5000)
        revenue = rnd.choice([rnd.randint(0, 30000), spend * rnd.choice([2, 4])])
        r = revenue / spend
        expected = "scale" if r >= 4 else "keep" if r >= 2 else "cut"
        assert roas_action(revenue, spend) == expected, f"roas_action({revenue}, {spend}) should be {expected!r}"
`,
      wrong: [
        `def roas_action(revenue, spend):\n    roas = revenue / spend\n    if roas > 4:\n        return "scale"\n    elif roas > 2:\n        return "keep"\n    return "cut"\n`,
        `def roas_action(revenue, spend):\n    if spend == 0:\n        return "no spend"\n    roas = revenue / spend\n    if roas >= 2:\n        return "keep"\n    elif roas >= 4:\n        return "scale"\n    return "cut"\n`,
      ],
      hints: ["Check spend == 0 first: dividing by zero would stop the program.", "Order matters: test the highest threshold first (>= 4), then >= 2.", "if spend == 0: return \"no spend\" … if roas >= 4: … elif roas >= 2: … else: …"],
      docs: [["Comparisons", ">= means \"greater than or equal\"; == compares, = assigns."], ["if / elif / else", "Python takes the first branch whose condition is True."]],
      takeaway: "Limits (exactly 2, exactly 4, zero spend) are where rules are most often written wrong — test them.",
    },
    {
      id: "py0.conversion-rate",
      version: 2,
      kind: "function",
      title: "Conversion rate, safely",
      mobile: ["py-start-5", "py-3", "py-err-2"],
      concepts: ["functions", "conditionals", "arithmetic-operators"],
      goal: "Write a function from scratch, with a guard for the empty case.",
      instructions: ["Write conversion_rate(conversions, visits): the share of visits that converted, in %, rounded to 2 decimals.", "A page with no visits has a rate of 0.0 (not an error).", "Return the value; do not print it inside the function."],
      starter: `# Write the function conversion_rate(conversions, visits) here.


print(conversion_rate(37, 1250))   # 2.96
`,
      solution: `def conversion_rate(conversions, visits):
    if visits == 0:
        return 0.0
    return round(conversions / visits * 100, 2)


print(conversion_rate(37, 1250))   # 2.96
`,
      tests: `def test_example():
    """37 conversions on 1,250 visits → 2.96."""
    assert "conversion_rate" in globals(), "Define a function named conversion_rate."
    assert conversion_rate(37, 1250) == 2.96, f"got {conversion_rate(37, 1250)}"

def test_no_visits():
    """No visits → 0.0."""
    assert conversion_rate(0, 0) == 0.0, f"got {conversion_rate(0, 0)}"

def test_returns():
    """The function returns its result (print shows it; return gives it back)."""
    assert conversion_rate(1, 4) is not None, "The function returns None: add return."

def test_new_data():
    """New pages (different at every test run)."""
    import random
    rnd = random.Random(SEED)
    for _ in range(30):
        visits = rnd.randint(1, 100000)
        conv = rnd.randint(0, visits)
        if round(conv / visits * 100, 2) != round(conv * 100 / visits, 2):
            continue   # exactly between two values: both ways of writing it are right
        assert conversion_rate(conv, visits) == round(conv / visits * 100, 2), f"conversion_rate({conv}, {visits})"
`,
      wrong: [`def conversion_rate(conversions, visits):\n    print(round(conversions / visits * 100, 2))\n`, `def conversion_rate(conversions, visits):\n    return round(conversions / visits * 100, 2)\n`],
      hints: ["Start with def conversion_rate(conversions, visits): and indent the body.", "Test visits == 0 before dividing.", "if visits == 0: return 0.0 — then return round(conversions / visits * 100, 2)"],
      docs: [["def", "def name(parameters): then an indented body; return sends a value back to the caller."], ["print vs return", "print shows a value on screen; return gives it to the code that called the function."]],
      takeaway: "Functions that return (rather than print) can be tested and reused in a report.",
    },
    {
      id: "py0.daily-spend",
      version: 1,
      kind: "function",
      title: "Total and best day",
      mobile: ["py-start-4", "py-3", "py-4"],
      concepts: ["loops", "lists", "functions"],
      goal: "Walk through a list with a for loop and keep a running total and a best value.",
      instructions: ["daily_spend is a list of amounts, one per day.", "Write summarise(daily_spend) that returns (total, best_day): the total spend, and the day number (starting at 1) with the highest spend — the first one if there is a tie.", "For an empty list, return (0, None). Use a for loop (the point is to write the loop yourself)."],
      starter: `def summarise(daily_spend):
    total = 0
    best_day = None
    # loop over the days here
    return total, best_day


print(summarise([120, 340, 90, 340]))   # (890, 2)
`,
      solution: `def summarise(daily_spend):
    total = 0
    best_day = None
    best = None
    for i, amount in enumerate(daily_spend):
        total += amount
        if best is None or amount > best:
            best = amount
            best_day = i + 1
    return total, best_day


print(summarise([120, 340, 90, 340]))   # (890, 2)
`,
      tests: `def test_example():
    """[120, 340, 90, 340] → (890, 2): the first of two equal best days."""
    assert summarise([120, 340, 90, 340]) == (890, 2), f"got {summarise([120, 340, 90, 340])}"

def test_empty():
    """An empty list → (0, None)."""
    assert summarise([]) == (0, None), f"got {summarise([])}"

def test_day_numbers_start_at_1():
    """Day numbers start at 1, not 0."""
    assert summarise([500])[1] == 1, f"one day: best day should be 1; got {summarise([500])[1]}"

def test_new_data():
    """New spend series (different at every test run)."""
    import random
    rnd = random.Random(SEED)
    for _ in range(20):
        xs = [rnd.randint(0, 900) for _ in range(rnd.randint(1, 31))]
        expected = (sum(xs), xs.index(max(xs)) + 1)
        assert summarise(xs) == expected, f"summarise({xs}) should be {expected}"
`,
      wrong: [`def summarise(daily_spend):\n    if not daily_spend:\n        return 0, None\n    return sum(daily_spend), daily_spend.index(max(daily_spend))\n`, `def summarise(daily_spend):\n    total, best_day, best = 0, None, None\n    for i, x in enumerate(daily_spend):\n        total += x\n        if best is None or x >= best:\n            best, best_day = x, i + 1\n    return total, best_day\n`],
      hints: ["total += amount adds each day to the running total.", "Keep the best amount seen so far; replace it only when a day is strictly higher (that keeps the first of equal days).", "for i, amount in enumerate(daily_spend): … best_day = i + 1"],
      docs: [["for", "for amount in daily_spend: runs the indented block once per element."], ["enumerate", "for i, x in enumerate(list): gives the position i (from 0) and the element x."]],
      takeaway: "A running total and a \"best so far\" are the two most common loop patterns in reporting.",
    },
    {
      id: "py0.losing",
      version: 1,
      kind: "function",
      title: "Campaigns that lose money",
      mobile: ["py-start-4", "py-4", "py-concepts-1"],
      concepts: ["lists", "loops", "conditionals", "tuples-and-sets"],
      goal: "Build a new list from the elements that meet a condition.",
      instructions: ["Each campaign is a tuple (name, spend, revenue).", "Write losing_campaigns(campaigns) that returns the list of names whose revenue is below their spend, in the original order."],
      starter: `def losing_campaigns(campaigns):
    losers = []
    ...
    return losers


campaigns = [("Spring brand", 1200, 4100), ("Lookalike", 1800, 1500), ("Coupons", 900, 900), ("Retargeting", 650, 400)]
print(losing_campaigns(campaigns))   # ['Lookalike', 'Retargeting']
`,
      solution: `def losing_campaigns(campaigns):
    losers = []
    for name, spend, revenue in campaigns:
        if revenue < spend:
            losers.append(name)
    return losers


campaigns = [("Spring brand", 1200, 4100), ("Lookalike", 1800, 1500), ("Coupons", 900, 900), ("Retargeting", 650, 400)]
print(losing_campaigns(campaigns))   # ['Lookalike', 'Retargeting']
`,
      tests: `def test_example():
    """Lookalike and Retargeting lose money; Coupons breaks even (not a loss)."""
    cs = [("Spring brand", 1200, 4100), ("Lookalike", 1800, 1500), ("Coupons", 900, 900), ("Retargeting", 650, 400)]
    assert losing_campaigns(cs) == ["Lookalike", "Retargeting"], f"got {losing_campaigns(cs)}"

def test_none():
    """No losing campaign → an empty list."""
    assert losing_campaigns([("A", 10, 20)]) == [], f"got {losing_campaigns([('A', 10, 20)])}"

def test_new_data():
    """New campaigns (different at every test run)."""
    import random
    rnd = random.Random(SEED)
    cs = [(f"C{i}", rnd.randint(1, 999), rnd.randint(0, 1999)) for i in range(25)]
    expected = [n for n, s, r in cs if r < s]
    assert losing_campaigns(cs) == expected, "some campaigns are missing or extra"
`,
      wrong: [`def losing_campaigns(campaigns):\n    return [n for n, s, r in campaigns if r <= s]\n`, `def losing_campaigns(campaigns):\n    for n, s, r in campaigns:\n        if r < s:\n            return [n]\n    return []\n`],
      hints: ["A for loop can unpack each tuple: for name, spend, revenue in campaigns:", "Inside the loop, append the name when revenue < spend.", "if revenue < spend: losers.append(name)"],
      docs: [["Lists", "losers.append(x) adds x at the end of the list."], ["Unpacking", "name, spend, revenue = ('A', 10, 20) gives one variable per element."]],
      takeaway: "Breaking even is not losing: the exact comparison (< or <=) is a business decision, write it on purpose.",
    },
    {
      id: "py0.runway",
      version: 1,
      kind: "function",
      title: "How many months of cash?",
      mobile: ["py-3", "py-start-4"],
      concepts: ["loops", "conditionals", "functions"],
      goal: "Use a while loop whose condition really ends, and guard the case where it would not.",
      instructions: ["A company has some cash and spends the same amount every month (its burn).", "Write months_of_runway(cash, monthly_burn) with a while loop: the number of whole months it can pay before cash would go below zero.", "If the burn is 0 or negative, cash never runs out: return None (otherwise the loop would never end)."],
      starter: `def months_of_runway(cash, monthly_burn):
    months = 0
    ...
    return months


print(months_of_runway(100000, 30000))   # 3
`,
      solution: `def months_of_runway(cash, monthly_burn):
    if monthly_burn <= 0:
        return None
    months = 0
    while cash - monthly_burn >= 0:
        cash -= monthly_burn
        months += 1
    return months


print(months_of_runway(100000, 30000))   # 3
`,
      tests: `def test_example():
    """100,000 of cash, 30,000 a month → 3 months."""
    assert months_of_runway(100000, 30000) == 3, f"got {months_of_runway(100000, 30000)}"

def test_exact():
    """90,000 at 30,000 a month → exactly 3 months."""
    assert months_of_runway(90000, 30000) == 3, f"got {months_of_runway(90000, 30000)}"

def test_no_burn():
    """No burn → None (and the program does not loop forever)."""
    assert months_of_runway(5000, 0) is None, f"got {months_of_runway(5000, 0)}"

def test_new_data():
    """New companies (different at every test run)."""
    import random
    rnd = random.Random(SEED)
    for _ in range(20):
        cash, burn = rnd.randint(0, 500000), rnd.randint(1, 80000)
        assert months_of_runway(cash, burn) == cash // burn, f"months_of_runway({cash}, {burn}) should be {cash // burn}"
`,
      wrong: [`def months_of_runway(cash, monthly_burn):\n    months = 0\n    while cash > 0:\n        cash -= monthly_burn\n        months += 1\n    return months\n`],
      hints: ["The loop continues while paying one more month keeps cash at 0 or more.", "Check monthly_burn <= 0 before the loop, or the loop never ends (the time limit would stop it).", "while cash - monthly_burn >= 0: cash -= monthly_burn; months += 1"],
      docs: [["while", "while condition: repeats the block as long as the condition is True — make sure it becomes False."], ["Stop", "If your code runs forever, press Stop: it is not a failure, just a loop to fix."]],
      takeaway: "Every while loop needs a reason to stop; the cases where it would not are the ones to guard.",
    },
    {
      id: "py0.by-channel",
      version: 1,
      kind: "function",
      title: "Conversions by channel",
      mobile: ["py-4"],
      concepts: ["dictionaries", "loops"],
      goal: "Accumulate totals in a dictionary.",
      instructions: ["rows is a list of (channel, conversions) pairs, possibly several per channel.", "Write conversions_by_channel(rows) that returns a dictionary: channel → total conversions."],
      starter: `def conversions_by_channel(rows):
    totals = {}
    ...
    return totals


rows = [("Search", 48), ("Social", 40), ("Search", 61), ("Affiliates", 22)]
print(conversions_by_channel(rows))   # {'Search': 109, 'Social': 40, 'Affiliates': 22}
`,
      solution: `def conversions_by_channel(rows):
    totals = {}
    for channel, conversions in rows:
        totals[channel] = totals.get(channel, 0) + conversions
    return totals


rows = [("Search", 48), ("Social", 40), ("Search", 61), ("Affiliates", 22)]
print(conversions_by_channel(rows))   # {'Search': 109, 'Social': 40, 'Affiliates': 22}
`,
      tests: `def test_example():
    """Search appears twice: 48 + 61 = 109."""
    rows = [("Search", 48), ("Social", 40), ("Search", 61), ("Affiliates", 22)]
    assert conversions_by_channel(rows) == {"Search": 109, "Social": 40, "Affiliates": 22}, f"got {conversions_by_channel(rows)}"

def test_empty():
    """No rows → an empty dictionary."""
    assert conversions_by_channel([]) == {}, f"got {conversions_by_channel([])}"

def test_new_data():
    """New rows (different at every test run)."""
    import random
    rnd = random.Random(SEED)
    rows = [(rnd.choice(["Search", "Social", "Email", "Affiliates", "Display"]), rnd.randint(0, 99)) for _ in range(40)]
    expected = {}
    for c, n in rows:
        expected[c] = expected.get(c, 0) + n
    assert conversions_by_channel(rows) == expected, "a channel total is wrong"
`,
      wrong: [`def conversions_by_channel(rows):\n    totals = {}\n    for channel, conversions in rows:\n        totals[channel] = conversions\n    return totals\n`],
      hints: ["A dictionary maps a key (the channel) to a value (its running total).", "totals.get(channel, 0) gives the current total, or 0 for a channel not seen yet.", "totals[channel] = totals.get(channel, 0) + conversions"],
      docs: [["dict", "d[key] = value stores; d[key] reads (KeyError if absent); d.get(key, default) reads safely."]],
      takeaway: "\"Total per category\" is a dictionary — and later a pandas groupby.",
    },
    {
      id: "py0.split-budget",
      version: 2,
      kind: "function",
      title: "Split a budget to the cent",
      mobile: ["py-4", "py-8", "py-start-5"],
      concepts: ["dictionaries", "arithmetic-operators", "functions", "loops"],
      goal: "Combine a dictionary, rounding and a loop so that the parts add up exactly.",
      instructions: ["shares maps each channel to its share of the budget in % (they add up to 100).", "Write split_budget(total, shares): channel → amount in euros with 2 decimals, so that the amounts add up exactly to total.", "Rule: give each channel its share rounded down to the cent, then give the cents left over to the channel with the largest share (the first one listed if several are equal).", "Count in whole cents before rounding down: Python stores decimals approximately, and 1138.85 * 100 gives 113884.99999999999, which would round down to a cent too few."],
      starter: `def split_budget(total, shares):
    ...


print(split_budget(100, {"Search": 33.33, "Social": 33.33, "Email": 33.34}))
# {'Search': 33.33, 'Social': 33.33, 'Email': 33.34}
`,
      solution: `import math

def split_budget(total, shares):
    total_cents = round(total * 100)
    cents = {}
    for channel, share in shares.items():
        cents[channel] = math.floor(total_cents * share / 100)
    left = total_cents - sum(cents.values())
    largest = max(shares, key=shares.get)
    cents[largest] += left
    return {channel: c / 100 for channel, c in cents.items()}


print(split_budget(100, {"Search": 33.33, "Social": 33.33, "Email": 33.34}))
# {'Search': 33.33, 'Social': 33.33, 'Email': 33.34}
`,
      tests: `def test_simple():
    """1,000 at 50 / 30 / 20 → 500, 300, 200."""
    r = split_budget(1000, {"Search": 50, "Social": 30, "Email": 20})
    assert r == {"Search": 500.0, "Social": 300.0, "Email": 200.0}, f"got {r}"

def test_adds_up():
    """1,000 in three equal thirds: the parts add up to exactly 1,000.00."""
    r = split_budget(1000, {"A": 100 / 3, "B": 100 / 3, "C": 100 / 3})
    assert round(sum(r.values()), 2) == 1000.0, f"sum is {sum(r.values())}"
    assert r == {"A": 333.34, "B": 333.33, "C": 333.33}, f"the extra cent goes to the first of the equal largest shares; got {r}"

def test_new_data():
    """New budgets and shares (different at every test run)."""
    import random, math
    rnd = random.Random(SEED)
    for _ in range(20):
        n = rnd.randint(2, 5)
        cuts = sorted(rnd.sample(range(1, 100), n - 1))
        parts = [b - a for a, b in zip([0] + cuts, cuts + [100])]
        shares = {f"ch{i}": p for i, p in enumerate(parts)}
        total = round(rnd.uniform(10, 20000), 2)
        r = split_budget(total, shares)
        assert set(r) == set(shares), "every channel needs an amount"
        assert round(sum(r.values()) * 100) == round(total * 100), f"amounts add up to {sum(r.values())}, not {total}"
        tc = round(total * 100)
        base = {k: math.floor(tc * v / 100) for k, v in shares.items()}
        big = max(shares, key=shares.get)
        base[big] += tc - sum(base.values())
        want = {k: c / 100 for k, c in base.items()}
        assert r == want, f"split_budget({total}, {shares}) should be {want}; got {r}. One cent away? Work in whole cents: round(total * 100), then share, then round down."
`,
      wrong: [`def split_budget(total, shares):\n    return {c: round(total * s / 100, 2) for c, s in shares.items()}\n`],
      hints: ["Work in whole cents (total × 100) to avoid decimal surprises, and convert back at the end.", "math.floor rounds down; the cents left over = total cents − the sum of the rounded-down parts.", "max(shares, key=shares.get) gives the channel with the largest share (the first one if equal)."],
      docs: [["math.floor", "import math, then math.floor(3.7) → 3."], ["Dictionary loops", "for key, value in d.items(): visits every pair."], ["max with key", "max(d, key=d.get) returns the key whose value is largest."]],
      takeaway: "Rounding each part separately rarely adds up: finance teams notice a missing cent.",
    },
    {
      id: "py0.report",
      version: 1,
      kind: "program",
      title: "A small campaign report",
      mobile: ["py-2", "py-4", "py-6"],
      concepts: ["string-formatting", "lists", "dictionaries", "loops", "writing-code-from-scratch"],
      goal: "Write a whole program that prints a readable report.",
      instructions: ["Print one line per campaign with conversions, sorted from the lowest CPA to the highest, formatted like: Spring brand: CPA €25.00", "Then print the campaigns without conversions, like: Banner test: no conversions", "Finally print one total line: Total: €4,850.00 spent, 162 conversions, CPA €29.94", "Amounts have 2 decimals; the total uses a thousands separator."],
      starter: `campaigns = [
    {"name": "Spring brand", "spend": 1200.0, "conversions": 48},
    {"name": "Lookalike", "spend": 1800.0, "conversions": 40},
    {"name": "Banner test", "spend": 350.0, "conversions": 0},
    {"name": "Coupons", "spend": 1500.0, "conversions": 74},
]

# Write the report here.
`,
      solution: `campaigns = [
    {"name": "Spring brand", "spend": 1200.0, "conversions": 48},
    {"name": "Lookalike", "spend": 1800.0, "conversions": 40},
    {"name": "Banner test", "spend": 350.0, "conversions": 0},
    {"name": "Coupons", "spend": 1500.0, "conversions": 74},
]

with_conv = [c for c in campaigns if c["conversions"] > 0]
without = [c for c in campaigns if c["conversions"] == 0]
for c in sorted(with_conv, key=lambda c: c["spend"] / c["conversions"]):
    print(f"{c['name']}: CPA €{c['spend'] / c['conversions']:.2f}")
for c in without:
    print(f"{c['name']}: no conversions")

spend = sum(c["spend"] for c in campaigns)
conversions = sum(c["conversions"] for c in campaigns)
print(f"Total: €{spend:,.2f} spent, {conversions} conversions, CPA €{spend / conversions:.2f}")
`,
      tests: `EXPECTED = [
    "Coupons: CPA €20.27",
    "Spring brand: CPA €25.00",
    "Lookalike: CPA €45.00",
    "Banner test: no conversions",
    "Total: €4,850.00 spent, 162 conversions, CPA €29.94",
]

def _lines():
    return [l.strip() for l in OUTPUT.strip().splitlines() if l.strip()]

def test_campaign_lines():
    """One line per campaign, lowest CPA first, 2 decimals."""
    got = _lines()[:3]
    assert got == EXPECTED[:3], f"expected {EXPECTED[:3]}, got {got}"

def test_no_conversions():
    """The campaign without conversions is listed, without a CPA (no division by zero)."""
    assert EXPECTED[3] in _lines(), "missing the line: Banner test: no conversions"

def test_total():
    """The total line, with a thousands separator."""
    assert _lines()[-1] == EXPECTED[4], f"last line should be {EXPECTED[4]!r}; got {_lines()[-1] if _lines() else None!r}"
`,
      wrong: [`campaigns = [{"name": "Spring brand", "spend": 1200.0, "conversions": 48}]\nfor c in campaigns:\n    print(f"{c['name']}: CPA €{c['spend'] / c['conversions']}")\n`],
      hints: ["Separate the campaigns with and without conversions first: dividing by 0 stops the program.", "sorted(list, key=...) sorts by the value the key function returns: here the CPA.", "f\"{x:.2f}\" shows 2 decimals; f\"{x:,.2f}\" adds the thousands separator."],
      docs: [["sorted", "sorted(items, key=lambda c: c['spend']) sorts by spend, lowest first."], ["Format", "f\"{1234.5:,.2f}\" → '1,234.50'."]],
      takeaway: "A report is code too: exact formats and edge cases (no conversions) are where trust is won or lost.",
    },
    {
      id: "py0.channel-summary",
      version: 1,
      kind: "function",
      title: "Channel summary",
      mobile: ["py-4", "py-concepts-2", "py-start-5"],
      concepts: ["dictionaries", "loops", "functions", "conditionals", "writing-code-from-scratch"],
      goal: "Combine everything: loop, nested dictionaries, a guard, rounding.",
      instructions: ["campaigns is a list of dictionaries with channel, spend and conversions.", "Write channel_summary(campaigns): a dictionary channel → {\"spend\": total spend, \"conversions\": total conversions, \"cpa\": spend ÷ conversions rounded to 2 decimals, or None when there are no conversions}."],
      starter: `def channel_summary(campaigns):
    ...


campaigns = [
    {"channel": "Search", "spend": 1200.0, "conversions": 48},
    {"channel": "Social", "spend": 1800.0, "conversions": 40},
    {"channel": "Search", "spend": 2300.0, "conversions": 61},
    {"channel": "Display", "spend": 350.0, "conversions": 0},
]
print(channel_summary(campaigns))
`,
      solution: `def channel_summary(campaigns):
    summary = {}
    for c in campaigns:
        s = summary.setdefault(c["channel"], {"spend": 0, "conversions": 0})
        s["spend"] += c["spend"]
        s["conversions"] += c["conversions"]
    for s in summary.values():
        s["cpa"] = round(s["spend"] / s["conversions"], 2) if s["conversions"] else None
    return summary


campaigns = [
    {"channel": "Search", "spend": 1200.0, "conversions": 48},
    {"channel": "Social", "spend": 1800.0, "conversions": 40},
    {"channel": "Search", "spend": 2300.0, "conversions": 61},
    {"channel": "Display", "spend": 350.0, "conversions": 0},
]
print(channel_summary(campaigns))
`,
      tests: `CAMPAIGNS = [
    {"channel": "Search", "spend": 1200.0, "conversions": 48},
    {"channel": "Social", "spend": 1800.0, "conversions": 40},
    {"channel": "Search", "spend": 2300.0, "conversions": 61},
    {"channel": "Display", "spend": 350.0, "conversions": 0},
]

def test_search():
    """Search: 3,500 spent, 109 conversions, CPA 32.11 (totals, not an average of CPAs)."""
    s = channel_summary(CAMPAIGNS)["Search"]
    assert s == {"spend": 3500.0, "conversions": 109, "cpa": 32.11}, f"got {s}"

def test_no_conversions():
    """Display has no conversions: cpa is None."""
    s = channel_summary(CAMPAIGNS)["Display"]
    assert s["cpa"] is None, f"got {s}"

def test_new_data():
    """New campaigns (different at every test run)."""
    import random
    rnd = random.Random(SEED)
    cs = [{"channel": rnd.choice("ABCD"), "spend": float(rnd.randint(0, 5000)), "conversions": rnd.choice([0, rnd.randint(1, 90)])} for _ in range(30)]
    r = channel_summary(cs)
    for ch in set(c["channel"] for c in cs):
        sp = sum(c["spend"] for c in cs if c["channel"] == ch)
        cv = sum(c["conversions"] for c in cs if c["channel"] == ch)
        exp = {"spend": sp, "conversions": cv, "cpa": round(sp / cv, 2) if cv else None}
        assert r.get(ch) == exp, f"channel {ch}: expected {exp}, got {r.get(ch)}"
`,
      wrong: [`def channel_summary(campaigns):\n    out = {}\n    for c in campaigns:\n        cpa = round(c["spend"] / c["conversions"], 2) if c["conversions"] else None\n        out[c["channel"]] = {"spend": c["spend"], "conversions": c["conversions"], "cpa": cpa}\n    return out\n`],
      hints: ["First add up spend and conversions per channel; compute the CPA only at the end.", "summary.setdefault(channel, {\"spend\": 0, \"conversions\": 0}) creates the inner dictionary the first time.", "Then: for s in summary.values(): s[\"cpa\"] = round(s[\"spend\"] / s[\"conversions\"], 2) if s[\"conversions\"] else None"],
      docs: [["Nested dictionaries", "summary['Search']['spend'] reads inside a dictionary stored in a dictionary."], ["setdefault", "d.setdefault(key, default) returns d[key], creating it with default if absent."]],
      takeaway: "A channel's CPA is total spend ÷ total conversions — not the average of its campaigns' CPAs.",
    },
  ],
};
