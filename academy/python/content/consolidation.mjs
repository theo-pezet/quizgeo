// Lot C (Forge tranche 5): second activities for skills that had only one,
// so that Reviews can check retention on a DIFFERENT task. Each one asks
// for the same skill in another situation, with other data and another
// trap — not a copy with new numbers. They join their modules (index.mjs).

const PY = (x) => JSON.stringify(x).replace(/null/g, "None").replace(/true/g, "True").replace(/false/g, "False");

// ---------- Module 0 ----------
export const M0_EXTRA = [
  {
    id: "py0.top-campaigns",
    version: 1,
    kind: "function",
    title: "The three best campaigns, fairly ranked",
    mobile: ["py-start-4", "py-4", "py-concepts-2"],
    concepts: ["lists", "conditionals", "slicing-and-comprehensions"],
    goal: "Filter, sort and slice a list — with a rule for ties and for campaigns too small to judge.",
    instructions: [
      "Each campaign is a dictionary {\"name\", \"spend\", \"revenue\"}. Write top_campaigns(campaigns, n=3, min_spend=500) returning the names of the n campaigns with the highest ROAS (revenue ÷ spend), best first.",
      "Ignore campaigns that spent less than min_spend: a tiny test with two lucky orders would top any ranking. Ties keep the original order. Fewer eligible campaigns than n: return them all.",
    ],
    starter: `def top_campaigns(campaigns, n=3, min_spend=500):
    ...


print(top_campaigns([
    {"name": "Brand", "spend": 2900, "revenue": 14500},
    {"name": "Test video", "spend": 120, "revenue": 1100},
    {"name": "Generic", "spend": 5200, "revenue": 19400},
    {"name": "Retargeting", "spend": 410, "revenue": 900},
    {"name": "Lookalike", "spend": 1600, "revenue": 3800},
]))
`,
    solution: `def top_campaigns(campaigns, n=3, min_spend=500):
    eligible = [c for c in campaigns if c["spend"] >= min_spend]
    ranked = sorted(eligible, key=lambda c: c["revenue"] / c["spend"], reverse=True)
    return [c["name"] for c in ranked[:n]]


print(top_campaigns([
    {"name": "Brand", "spend": 2900, "revenue": 14500},
    {"name": "Test video", "spend": 120, "revenue": 1100},
    {"name": "Generic", "spend": 5200, "revenue": 19400},
    {"name": "Retargeting", "spend": 410, "revenue": 900},
    {"name": "Lookalike", "spend": 1600, "revenue": 3800},
]))
`,
    tests: `import random as _random
C = [{"name": "Brand", "spend": 2900, "revenue": 14500}, {"name": "Test video", "spend": 120, "revenue": 1100}, {"name": "Generic", "spend": 5200, "revenue": 19400}, {"name": "Retargeting", "spend": 410, "revenue": 900}, {"name": "Lookalike", "spend": 1600, "revenue": 3800}]

def test_example():
    """Brand, Generic, Lookalike — the tiny test video is not ranked."""
    assert top_campaigns(C) == ["Brand", "Generic", "Lookalike"], top_campaigns(C)

def test_ties_and_short_lists():
    """Equal ROAS keeps the original order; fewer campaigns than n gives them all; none eligible gives []."""
    t = [{"name": "A", "spend": 1000, "revenue": 3000}, {"name": "B", "spend": 2000, "revenue": 6000}]
    assert top_campaigns(t) == ["A", "B"]
    assert top_campaigns(t, min_spend=5000) == []

def test_new_data():
    """Random campaigns (different at every test run)."""
    rnd = _random.Random(SEED)
    cs = [{"name": f"c{i}", "spend": rnd.choice([100, 300, 800, 1500, 4000]), "revenue": rnd.randint(0, 20000)} for i in range(15)]
    n = rnd.randint(1, 6)
    exp = [c["name"] for c in sorted([c for c in cs if c["spend"] >= 500], key=lambda c: -c["revenue"] / c["spend"])][:n]
    assert top_campaigns(cs, n=n) == exp
`,
    wrong: [
      `def top_campaigns(campaigns, n=3, min_spend=500):\n    return [c["name"] for c in sorted(campaigns, key=lambda c: c["revenue"] / c["spend"], reverse=True)[:n]]\n`,
      `def top_campaigns(campaigns, n=3, min_spend=500):\n    e = [c for c in campaigns if c["spend"] >= min_spend]\n    return [c["name"] for c in sorted(e, key=lambda c: c["revenue"], reverse=True)[:n]]\n`,
    ],
    hints: ["First the eligible list: [c for c in campaigns if c[\"spend\"] >= min_spend].", "sorted(..., key=lambda c: c[\"revenue\"] / c[\"spend\"], reverse=True) — sorted keeps ties in their original order.", "Slicing [:n] never fails on a short list."],
    docs: [["sorted(list, key=..., reverse=True)", "Returns a new sorted list; stable: equal keys keep their order."], ["Slicing", "lst[:n] gives at most n elements, fewer if the list is shorter."]],
    takeaway: "A ranking is a rule: what is eligible, what is compared, what happens on ties.",
    skill: "python.lists.write",
    objectives: { test_ties_and_short_lists: "python.conditionals.write" },
  },
  {
    id: "py0.budget-printout",
    version: 1,
    kind: "program",
    title: "A budget printout from text fields",
    mobile: ["py-start-2", "py-2", "py-concepts-1"],
    concepts: ["variables-and-types", "python-programs", "string-formatting"],
    goal: "Convert form fields (all text) to the right types, then print a short, correct summary.",
    instructions: [
      "A web form sends everything as text: FIELDS below. Convert monthly_budget to an int (\"12000\"), share_search to a float (\"0.45\"), months to an int and active to a bool (\"yes\" → True, \"no\" → False — bool(\"no\") is True, careful).",
      "Then print exactly two lines: \"Search budget: 5,400 € per month (45%)\" and \"Total over 6 months: 72,000 €\" — or \"Paused\" alone on one line if active is False.",
    ],
    starter: `FIELDS = {"monthly_budget": "12000", "share_search": "0.45", "months": "6", "active": "yes"}

budget = FIELDS["monthly_budget"]
share = FIELDS["share_search"]
months = FIELDS["months"]
active = bool(FIELDS["active"])
...
`,
    solution: `FIELDS = {"monthly_budget": "12000", "share_search": "0.45", "months": "6", "active": "yes"}

budget = int(FIELDS["monthly_budget"])
share = float(FIELDS["share_search"])
months = int(FIELDS["months"])
active = FIELDS["active"].strip().lower() == "yes"

if active:
    print(f"Search budget: {round(budget * share):,} € per month ({share:.0%})")
    print(f"Total over {months} months: {budget * months:,} €")
else:
    print("Paused")
`,
    tests: `def test_printed():
    """The two lines are printed exactly as asked."""
    assert OUTPUT.splitlines() == ["Search budget: 5,400 € per month (45%)", "Total over 6 months: 72,000 €"], OUTPUT

def test_types():
    """The values were converted: budget and months are int, share a float, active a real bool."""
    assert type(budget) is int and type(months) is int and type(share) is float, (type(budget), type(months), type(share))
    assert active is True
`,
    wrong: [
      `FIELDS = {"monthly_budget": "12000", "share_search": "0.45", "months": "6", "active": "yes"}\nbudget = float(FIELDS["monthly_budget"])\nshare = float(FIELDS["share_search"])\nmonths = int(FIELDS["months"])\nactive = bool(FIELDS["active"])\nprint(f"Search budget: {budget * share:,.0f} € per month ({share:.0%})")\nprint(f"Total over {months} months: {budget * months:,.0f} €")\n`,
      `FIELDS = {"monthly_budget": "12000", "share_search": "0.45", "months": "6", "active": "yes"}\nbudget = int(FIELDS["monthly_budget"])\nshare = float(FIELDS["share_search"])\nmonths = int(FIELDS["months"])\nactive = True\nprint("Search budget:", budget * share, "€ per month")\nprint("Total over", months, "months:", budget * months, "€")\n`,
    ],
    hints: ["int(\"12000\"), float(\"0.45\"): conversion functions.", "bool(\"no\") is True (any non-empty text is true): compare the text instead, == \"yes\".", "f\"{5400:,}\" gives 5,400; f\"{0.45:.0%}\" gives 45%."],
    docs: [["Text from forms", "Everything typed by people arrives as str; convert once, at the entrance, with the right type."], ["bool(text)", "False only for the empty string. Parse yes/no explicitly."]],
    takeaway: "Convert at the door, with the type you mean — bool(\"no\") is not no.",
    skill: "python.variables-and-types.write",
    objectives: { test_printed: "python.python-programs.write" },
  },
];

// ---------- Module 2 ----------
export const M2_EXTRA = [
  {
    id: "py2.weekly-crash",
    version: 1,
    kind: "debug",
    title: "Repair: a weekly digest that crashes on real weeks",
    mobile: ["py-err-2", "py-4", "py-concepts-2"],
    concepts: ["lists", "dictionaries", "reading-tracebacks"],
    goal: "Fix an off-by-one loop, an empty max() and a dictionary updated with the wrong key — without changing what the digest says on good weeks.",
    instructions: [
      "digest(days) receives the 7 days of a week as dictionaries {\"day\", \"orders\", \"channel\"} and returns (best_day, orders_by_channel, growth): the day with the most orders, a dict channel → orders, and the list of day-to-day changes (6 numbers for 7 days).",
      "It crashes or lies on three real weeks (tests): a week with no data, a channel seen for the first time, and the last day forgotten. Read each traceback, fix the cause.",
    ],
    starter: `def digest(days):
    best = max(days, key=lambda d: d["orders"])["day"]
    by_channel = {}
    for d in days:
        by_channel[d["channel"]] = by_channel[d["channel"]] + d["orders"]
    growth = [days[i + 1]["orders"] - days[i]["orders"] for i in range(len(days) - 2)]
    return best, by_channel, growth
`,
    solution: `def digest(days):
    if not days:
        return None, {}, []
    best = max(days, key=lambda d: d["orders"])["day"]
    by_channel = {}
    for d in days:
        by_channel[d["channel"]] = by_channel.get(d["channel"], 0) + d["orders"]
    growth = [days[i + 1]["orders"] - days[i]["orders"] for i in range(len(days) - 1)]
    return best, by_channel, growth
`,
    tests: `WEEK = [{"day": d, "orders": o, "channel": c} for d, o, c in [("Mon", 30, "Search"), ("Tue", 25, "Email"), ("Wed", 41, "Search"), ("Thu", 38, "Social"), ("Fri", 40, "Search"), ("Sat", 52, "Email"), ("Sun", 47, "Search")]]

def test_good_week():
    """A normal week: best day, totals by channel (first sighting of a channel works), 6 changes."""
    best, by, g = digest(WEEK)
    assert best == "Sat" and by == {"Search": 158, "Email": 77, "Social": 38}, (best, by)
    assert g == [-5, 16, -3, 2, 12, -5], g

def test_empty_week():
    """No data: (None, {}, []) instead of a ValueError from max()."""
    assert digest([]) == (None, {}, [])

def test_ties_unchanged():
    """Equal days: the first one stays the best day, as before the fix."""
    assert digest([{"day": "Mon", "orders": 5, "channel": "A"}, {"day": "Tue", "orders": 5, "channel": "A"}])[0] == "Mon"
`,
    wrong: [
      `def digest(days):\n    if not days:\n        return None, {}, []\n    best = max(days, key=lambda d: d["orders"])["day"]\n    by_channel = {}\n    for d in days:\n        by_channel[d["channel"]] = d["orders"]\n    growth = [days[i + 1]["orders"] - days[i]["orders"] for i in range(len(days) - 1)]\n    return best, by_channel, growth\n`,
      `def digest(days):\n    if not days:\n        return None, {}, []\n    best = max(days, key=lambda d: d["orders"])["day"]\n    by_channel = {}\n    for d in days:\n        by_channel[d["channel"]] = by_channel.get(d["channel"], 0) + d["orders"]\n    growth = [days[i]["orders"] - days[i - 1]["orders"] for i in range(len(days))]\n    return best, by_channel, growth\n`,
    ],
    hints: ["Run the empty week first: max() of an empty list raises ValueError — return early.", "by_channel[key] + … fails the first time a key appears: by_channel.get(key, 0).", "7 days give 6 changes: range(len(days) - 1)."],
    docs: [["max() on an empty list", "ValueError: max() arg is an empty sequence. Check first, or pass default=…."], ["dict.get(key, default)", "Reads a key that may be absent without KeyError."], ["Off-by-one", "n items have n − 1 gaps between them: check the last index by hand."]],
    takeaway: "Three different crashes, one habit: read the traceback, find the data that triggers it, fix the cause.",
    skill: "python.lists.debug",
    objectives: { test_good_week: "python.dictionaries.debug" },
  },
  {
    id: "py2.email-dedup",
    version: 1,
    kind: "debug",
    title: "Repair: duplicate subscribers that are not duplicates",
    mobile: ["py-5", "py-6", "py-err-2"],
    concepts: ["string-methods", "tuples-and-sets"],
    goal: "Fix an email normalisation that merges different people and misses real duplicates.",
    instructions: [
      "unique_subscribers(emails) should count the distinct addresses after normalisation: spaces around removed, letters lower-cased. It also must not merge different addresses.",
      "The current code removes every space and every dot (\"first.last@x.com\" and \"firstlast@x.com\" are different mailboxes for most providers) and forgets the upper-case ones. Fix normalise(), keep the rest.",
    ],
    starter: `def normalise(email):
    return email.replace(" ", "").replace(".", "")


def unique_subscribers(emails):
    return len({normalise(e) for e in emails if e.strip()})
`,
    solution: `def normalise(email):
    return email.strip().lower()


def unique_subscribers(emails):
    return len({normalise(e) for e in emails if e.strip()})
`,
    tests: `import random as _random

def test_real_duplicates():
    """Spaces around and capital letters do not make a new subscriber."""
    assert unique_subscribers([" lea@shop.fr", "LEA@shop.fr", "lea@shop.fr "]) == 1
    assert normalise("  Sam.Roy@Example.COM ") == "sam.roy@example.com"

def test_different_people_stay_different():
    """Dots are part of the address: first.last@ and firstlast@ are two subscribers; empty lines are ignored."""
    assert unique_subscribers(["first.last@x.com", "firstlast@x.com", "", "  "]) == 2

def test_new_list():
    """A generated list (different at every test run)."""
    rnd = _random.Random(SEED)
    base = [f"user.{i}@shop{rnd.randint(1, 3)}.com" for i in range(30)]
    noisy = [rnd.choice([e, e.upper(), " " + e, e + " ", e.capitalize()]) for e in base for _ in range(rnd.randint(1, 3))]
    rnd.shuffle(noisy)
    assert unique_subscribers(noisy) == len(set(base))
`,
    wrong: [
      `def normalise(email):\n    return email.strip().lower().replace(".", "")\n\ndef unique_subscribers(emails):\n    return len({normalise(e) for e in emails if e.strip()})\n`,
      `def normalise(email):\n    return email.strip()\n\ndef unique_subscribers(emails):\n    return len({normalise(e) for e in emails if e.strip()})\n`,
    ],
    hints: ["strip() removes spaces at both ends only; replace(\" \", \"\") removes them everywhere.", "lower() makes LEA@ and lea@ equal.", "Do not invent rules (dots, + aliases): a wrong merge loses a real subscriber."],
    docs: [["str.strip(), str.lower()", "Trim the ends; lower-case every letter."], ["Normalise only what you know", "Each extra rule must be true for every address it touches."]],
    takeaway: "A cleaning rule that is too strong is a bug too: it merges different people.",
    skill: "python.string-methods.debug",
  },
  {
    id: "py2.traceback-chain",
    version: 1,
    kind: "questions",
    title: "Read a traceback through three functions",
    mobile: ["py-err-1", "py-7"],
    concepts: ["reading-tracebacks", "functions"],
    goal: "Follow an error from the line that crashed back to the function that caused it.",
    instructions: [
      "A report script crashed with this traceback:",
      "Traceback (most recent call last): File \"report.py\", line 21, in <module> print(summary(rows)) · File \"report.py\", line 15, in summary total = sum(cpa(r) for r in rows) · File \"report.py\", line 15, in <genexpr> · File \"report.py\", line 9, in cpa return r[\"spend\"] / conv · TypeError: unsupported operand type(s) for /: 'float' and 'NoneType'",
      "Lines 5–9: def conversions(r): if r[\"clicks\"]: return r[\"orders\"] — and def cpa(r): conv = conversions(r); return r[\"spend\"] / conv.",
    ],
    questions: [
      { id: "q_where", prompt: "Which line raised the error?", options: ["Line 21, print(summary(rows))", "Line 15, the sum", "Line 9, the division in cpa()", "Line 5, def conversions"], answer: 2, explain: "The last frame of the traceback is where the error happened: line 9, in cpa().", skill: "python.reading-tracebacks.read" },
      { id: "q_what", prompt: "What does the message say?", options: ["spend is missing", "conv is None: a number was divided by None", "Division by zero", "rows is empty"], answer: 1, explain: "'float' and 'NoneType': the right operand of / was None.", skill: "python.reading-tracebacks.read" },
      { id: "q_cause", prompt: "Where does that None come from?", options: ["From print()", "From conversions(): when clicks is 0 it reaches the end without return, so it returns None", "From sum(), which returns None on generators", "From the CSV reader"], answer: 1, explain: "A function that ends without return gives None. The crash is in cpa(), the cause is in conversions().", skill: "python.reading-tracebacks.read" },
    ],
    hints: ["Read from the bottom: the last line is the error, the frame above is where it happened.", "Which variable is None on that line?", "Where is that variable computed?"],
    docs: [["Traceback order", "Most recent call last: the bottom frame crashed; the frames above called it."], ["Missing return", "A path through a function without return gives None — a classic source of NoneType errors far away."]],
    takeaway: "The crash line and the cause line are often different: follow the value back.",
  },
  {
    id: "py2.ai-sort",
    version: 1,
    kind: "questions",
    title: "AI-written code: what does it change behind your back?",
    mobile: ["py-audit-1", "py-concepts-2"],
    concepts: ["reviewing-generated-code", "lists"],
    goal: "Predict what an assistant's helper really does to the data you pass it — before running it.",
    instructions: [
      "An assistant wrote: def top3(campaigns): campaigns.sort(key=lambda c: c[\"roas\"], reverse=True); return campaigns[:3]",
      "Your report then runs: plan = [Video (roas 1.1), Generic (3.7), Brand (5.0), Lookalike (2.4)]; best = top3(plan); print(plan[0][\"name\"]) — and later sends plan, in its original order, to the media agency.",
    ],
    questions: [
      { id: "q_print", prompt: "What does print(plan[0][\"name\"]) show?", options: ["Video, the first campaign of the plan", "Brand", "Generic", "An error"], answer: 1, explain: "top3 sorted plan itself: its first element is now the best ROAS, Brand — not Video.", skill: "python.reviewing-generated-code.read" },
      { id: "q_side", prompt: "What happened to plan?", options: ["Nothing: top3 works on a copy", "It is now sorted by ROAS: list.sort() changes the caller's list", "It lost its last element", "It was converted to a tuple"], answer: 1, explain: "list.sort() sorts in place and returns None; the caller's list is reordered — the agency receives the wrong order.", skill: "python.reviewing-generated-code.read" },
      { id: "q_fix", prompt: "The smallest correct fix?", options: ["return sorted(campaigns, key=lambda c: c[\"roas\"], reverse=True)[:3]", "Add campaigns = campaigns at the start", "Use reverse=False", "Return campaigns[-3:]"], answer: 0, explain: "sorted() returns a new list and leaves the argument untouched.", skill: "python.reviewing-generated-code.debug" },
    ],
    hints: ["Does .sort() return a new list?", "plan and campaigns are two names for the same list.", "Which built-in sorts without touching its argument?"],
    docs: [["list.sort() vs sorted()", "sort() reorders the list itself and returns None; sorted() returns a new list."], ["Side effects", "A helper that modifies its argument surprises every caller: read AI-written code for what it changes, not only what it returns."]],
    takeaway: "Ask of any generated helper: what does it return — and what does it change?",
  },
];

// ---------- Module 3 (pandas) ----------
export const M3_EXTRA = [
  {
    id: "py3.pd-monthly",
    version: 1,
    kind: "function",
    requires: ["pandas"],
    timeoutMs: 40000,
    title: "Another shop's export: read it, clean it, sum it by month",
    mobile: ["py-9", "py-10"],
    concepts: ["pandas-reading-data", "pandas-cleaning", "pandas-aggregating"],
    goal: "Read a German export (semicolons, decimal commas, DD.MM.YYYY), remove its duplicate day, and compute monthly ROAS from totals.",
    instructions: [
      "/data/daily-de.csv: one row per day — date (DD.MM.YYYY), sessions, orders, revenue and spend with decimal commas, separated by semicolons. One day was exported twice.",
      "Write load_de(path) returning a clean DataFrame (numbers as numbers, date as datetime, the duplicate removed), and monthly(df) returning a DataFrame indexed by month (\"2026-01\" …) with sessions, orders, revenue, spend (sums, revenue and spend rounded to 2 decimals) and roas = revenue ÷ spend from the monthly totals, rounded to 2.",
    ],
    starter: `import pandas as pd


def load_de(path):
    ...


def monthly(df):
    ...


print(monthly(load_de("/data/daily-de.csv")))
`,
    solution: `import pandas as pd


def load_de(path):
    df = pd.read_csv(path, sep=";", decimal=",")
    df["date"] = pd.to_datetime(df["date"], format="%d.%m.%Y")
    return df.drop_duplicates().reset_index(drop=True)


def monthly(df):
    m = df.groupby(df["date"].dt.strftime("%Y-%m"))[["sessions", "orders", "revenue", "spend"]].sum()
    m[["revenue", "spend"]] = m[["revenue", "spend"]].round(2)
    m["roas"] = (m["revenue"] / m["spend"]).round(2)
    return m


print(monthly(load_de("/data/daily-de.csv")))
`,
    dataFiles: { "daily-de.csv": "datasets/timeseries/daily-de.csv" },
    tests: `import csv as _csv, random as _random
from datetime import datetime as _dt

def _ref(path):
    seen, months = set(), {}
    for r in _csv.DictReader(open(path, encoding="utf-8"), delimiter=";"):
        k = tuple(r.values())
        if k in seen: continue
        seen.add(k)
        m = _dt.strptime(r["date"], "%d.%m.%Y").strftime("%Y-%m")
        t = months.setdefault(m, [0, 0, 0.0, 0.0])
        t[0] += int(r["sessions"]); t[1] += int(r["orders"]); t[2] += float(r["revenue"].replace(",", ".")); t[3] += float(r["spend"].replace(",", "."))
    return {m: (t[0], t[1], round(t[2], 2), round(t[3], 2), round(t[2] / t[3], 2)) for m, t in months.items()}

def _got(path):
    m = monthly(load_de(path))
    return {str(k): (int(r["sessions"]), int(r["orders"]), round(float(r["revenue"]), 2), round(float(r["spend"]), 2), round(float(r["roas"]), 2)) for k, r in m.iterrows()}

def test_read():
    """Numbers and dates are read as numbers and dates; the duplicate day is gone."""
    df = load_de("/data/daily-de.csv")
    assert df["revenue"].dtype.kind == "f" and df["sessions"].dtype.kind == "i" and str(df["date"].dtype).startswith("datetime64")
    assert df["date"].is_unique, "a day appears twice"

def test_months():
    """Monthly totals and ROAS from totals match the reference."""
    got, ref = _got("/data/daily-de.csv"), _ref("/data/daily-de.csv")
    bad = [m for m in ref if got.get(m) is None or any(abs(a - b) > 0.0100001 for a, b in zip(got[m], ref[m]))]
    assert not bad, [(m, got.get(m), ref[m]) for m in bad[:2]]

def test_other_extract():
    """A random extract with another duplicated day (different at every test run)."""
    rnd = _random.Random(SEED)
    lines = open("/data/daily-de.csv", encoding="utf-8").read().splitlines()
    body = rnd.sample(lines[1:], 120)
    body.append(rnd.choice(body))
    open("/data/extract.csv", "w", encoding="utf-8").write("\\n".join([lines[0]] + body) + "\\n")
    got, ref = _got("/data/extract.csv"), _ref("/data/extract.csv")
    assert set(got) == set(ref) and all(abs(a - b) <= 0.0100001 for m in ref for a, b in zip(got[m], ref[m]))
`,
    wrong: [
      `import pandas as pd\n\ndef load_de(path):\n    df = pd.read_csv(path, sep=";", decimal=",")\n    df["date"] = pd.to_datetime(df["date"], format="%d.%m.%Y")\n    return df\n\ndef monthly(df):\n    m = df.groupby(df["date"].dt.strftime("%Y-%m"))[["sessions", "orders", "revenue", "spend"]].sum()\n    m[["revenue", "spend"]] = m[["revenue", "spend"]].round(2)\n    m["roas"] = (m["revenue"] / m["spend"]).round(2)\n    return m\n`,
      `import pandas as pd\n\ndef load_de(path):\n    df = pd.read_csv(path, sep=";", decimal=",")\n    df["date"] = pd.to_datetime(df["date"], format="%d.%m.%Y")\n    return df.drop_duplicates()\n\ndef monthly(df):\n    d = df.assign(roas=df["revenue"] / df["spend"])\n    m = d.groupby(d["date"].dt.strftime("%Y-%m"))[["sessions", "orders", "revenue", "spend"]].sum().round(2)\n    m["roas"] = d.groupby(d["date"].dt.strftime("%Y-%m"))["roas"].mean().round(2)\n    return m\n`,
    ],
    hints: ["pd.read_csv(path, sep=\";\", decimal=\",\") reads semicolons and decimal commas.", "pd.to_datetime(..., format=\"%d.%m.%Y\") — say the format, do not let pandas guess day and month.", "Group by df[\"date\"].dt.strftime(\"%Y-%m\"), sum, then roas = revenue ÷ spend on the sums."],
    docs: [["read_csv(sep=…, decimal=…)", "European exports often use ; as separator and , as decimal mark."], ["Explicit date formats", "An explicit format refuses what does not fit instead of silently swapping day and month."]],
    takeaway: "Same skills, another export: read with its conventions, clean its own defect, aggregate before dividing.",
    skill: "python.pandas-cleaning.write",
    objectives: { test_read: "python.pandas-reading-data.write", test_months: "python.pandas-aggregating.write" },
  },
];

// ---------- Module 5 ----------
export const M5_EXTRA = [
  {
    id: "py5.log-validation",
    version: 1,
    kind: "function",
    title: "Validate rows, log the reasons, keep going",
    mobile: ["py-err-4", "py-outils-1"],
    concepts: ["debugging-and-logging", "data-validation", "exception-handling"],
    goal: "A validation step that logs each rejected row with its line number and reason, and a summary — without stopping at the first bad row.",
    instructions: [
      "Write validate(rows, logger) for a list of dictionaries read from a CSV (all values text, \"line\" holds the CSV line number). A row is valid when spend and revenue are numbers ≥ 0 and orders is a whole number ≥ 0. Return the list of valid rows with numbers converted.",
      "For each rejected row, log a WARNING \"line N: <reason>\" (one message per row, reasons separated by \"; \"); at the end log an INFO \"K valid rows, R rejected\". An empty list is an ERROR log and returns [].",
    ],
    starter: `import logging


def validate(rows, logger):
    ...


logging.basicConfig(level=logging.INFO, format="%(levelname)s %(message)s")
rows = [
    {"line": "2", "spend": "120.5", "revenue": "300", "orders": "4"},
    {"line": "3", "spend": "-10", "revenue": "n/a", "orders": "2"},
    {"line": "4", "spend": "80", "revenue": "95", "orders": "1.5"},
]
print(validate(rows, logging.getLogger("check")))
`,
    solution: `import logging


def validate(rows, logger):
    if not rows:
        logger.error("no rows to validate")
        return []
    valid = []
    for r in rows:
        problems, out = [], {}
        for key in ("spend", "revenue"):
            try:
                out[key] = float(r[key])
                if out[key] < 0:
                    problems.append(f"{key} is negative")
            except ValueError:
                problems.append(f"{key} is not a number: {r[key]!r}")
        try:
            out["orders"] = int(r["orders"])
            if out["orders"] < 0:
                problems.append("orders is negative")
        except ValueError:
            problems.append(f"orders is not a whole number: {r['orders']!r}")
        if problems:
            logger.warning("line %s: %s", r["line"], "; ".join(problems))
        else:
            valid.append(out)
    logger.info("%d valid rows, %d rejected", len(valid), len(rows) - len(valid))
    return valid


logging.basicConfig(level=logging.INFO, format="%(levelname)s %(message)s")
rows = [
    {"line": "2", "spend": "120.5", "revenue": "300", "orders": "4"},
    {"line": "3", "spend": "-10", "revenue": "n/a", "orders": "2"},
    {"line": "4", "spend": "80", "revenue": "95", "orders": "1.5"},
]
print(validate(rows, logging.getLogger("check")))
`,
    tests: `import logging as _logging, random as _random

class _Grab(_logging.Handler):
    def __init__(self):
        super().__init__(); self.records = []
    def emit(self, record):
        self.records.append((record.levelname, record.getMessage()))

def _run(rows):
    log = _logging.getLogger(f"skilltrail-validate-{id(rows)}"); log.setLevel(_logging.DEBUG); log.propagate = False
    h = _Grab(); log.handlers = [h]
    return validate(rows, log), h.records

def test_example():
    """One valid row; lines 3 and 4 rejected with all their reasons; a summary at the end."""
    rows = [{"line": "2", "spend": "120.5", "revenue": "300", "orders": "4"}, {"line": "3", "spend": "-10", "revenue": "n/a", "orders": "2"}, {"line": "4", "spend": "80", "revenue": "95", "orders": "1.5"}]
    valid, rec = _run(rows)
    assert valid == [{"spend": 120.5, "revenue": 300.0, "orders": 4}], valid
    warns = [m for lv, m in rec if lv == "WARNING"]
    assert len(warns) == 2 and warns[0].startswith("line 3: ") and "negative" in warns[0] and "'n/a'" in warns[0] and warns[1].startswith("line 4: "), warns
    assert rec[-1] == ("INFO", "1 valid rows, 2 rejected"), rec[-1]

def test_empty():
    """No rows: an ERROR record and an empty list."""
    valid, rec = _run([])
    assert valid == [] and rec and rec[0][0] == "ERROR"

def test_generated_rows():
    """Generated rows (different at every test run): the right count is rejected, one warning each."""
    rnd = _random.Random(SEED)
    rows, bad = [], 0
    for i in range(40):
        r = {"line": str(i + 2), "spend": f"{rnd.uniform(0, 500):.2f}", "revenue": f"{rnd.uniform(0, 900):.2f}", "orders": str(rnd.randint(0, 20))}
        if rnd.random() < 0.3:
            k = rnd.choice(["spend", "revenue", "orders"]); r[k] = rnd.choice(["", "x", "-3"]); bad += 1
        rows.append(r)
    valid, rec = _run(rows)
    assert len(valid) == 40 - bad and sum(lv == "WARNING" for lv, _ in rec) == bad
`,
    wrong: [
      `def validate(rows, logger):\n    out = []\n    for r in rows:\n        try:\n            out.append({"spend": float(r["spend"]), "revenue": float(r["revenue"]), "orders": int(r["orders"])})\n        except ValueError as e:\n            logger.warning("line %s: %s", r["line"], e)\n    logger.info("%d valid rows, %d rejected", len(out), len(rows) - len(out))\n    return out\n`,
      `def validate(rows, logger):\n    out = []\n    for r in rows:\n        out.append({"spend": float(r["spend"]), "revenue": float(r["revenue"]), "orders": int(r["orders"])})\n    return out\n`,
    ],
    hints: ["Collect the problems of a row in a list; log once per row, joined with \"; \".", "A negative number is readable but invalid: check after converting.", "logger.warning(\"line %s: %s\", line, text) — the logger formats the message."],
    docs: [["Log levels", "INFO: what happened; WARNING: something was skipped but the run continues; ERROR: the run cannot do its job."], ["Keep going", "In a batch, one bad row should not stop the others — but every rejection must leave a trace."]],
    takeaway: "Reject, say why, count, continue: a validation step you can audit after the fact.",
    skill: "python.debugging-and-logging.write",
    objectives: { test_example: "python.data-validation.write" },
  },
  {
    id: "py5.fix-monthly",
    version: 1,
    kind: "debug",
    requires: ["pandas"],
    timeoutMs: 40000,
    title: "Repair: a monthly chart that compares the wrong things",
    mobile: ["py-11"],
    concepts: ["time-series-in-pandas", "pandas-aggregating"],
    goal: "Fix a monthly summary that averages daily ratios and shows the unfinished month as if it were complete.",
    instructions: [
      "monthly_summary(df) should return, per calendar month, revenue, orders, conversion rate from the monthly totals (orders ÷ sessions), days with data, and complete (all calendar days present).",
      "The current code averages the daily conversion rates and counts every month as complete, so November 2026 (29 days of data) looks like a fall and the outage month looks normal. Fix it.",
    ],
    starter: `import pandas as pd


def monthly_summary(df):
    d = df.set_index("date")
    d["cr"] = d["orders"] / d["sessions"]
    m = d.resample("MS")
    out = m[["revenue", "orders"]].sum()
    out["conversion_rate"] = m["cr"].mean()
    out["days"] = m["orders"].count()
    out["complete"] = True
    return out


df = pd.read_csv("/data/daily-fr.csv", parse_dates=["date"])
print(monthly_summary(df).tail(4))
`,
    solution: `import pandas as pd


def monthly_summary(df):
    m = df.set_index("date").resample("MS")
    out = m[["revenue", "orders", "sessions"]].sum()
    out["conversion_rate"] = out["orders"] / out["sessions"]
    out["days"] = m["orders"].count()
    out["complete"] = out["days"] == out.index.days_in_month
    return out.drop(columns="sessions")


df = pd.read_csv("/data/daily-fr.csv", parse_dates=["date"])
print(monthly_summary(df).tail(4))
`,
    dataFiles: { "daily-fr.csv": "datasets/timeseries/daily-fr.csv" },
    tests: `import csv as _csv, calendar as _cal

def _ref():
    t = {}
    for r in _csv.DictReader(open("/data/daily-fr.csv")):
        m = r["date"][:7]
        x = t.setdefault(m, [0, 0, 0, 0.0]); x[0] += 1; x[1] += int(r["orders"]); x[2] += int(r["sessions"]); x[3] += float(r["revenue"])
    return {m: {"days": x[0], "cr": x[1] / x[2], "complete": x[0] == _cal.monthrange(int(m[:4]), int(m[5:]))[1]} for m, x in t.items()}

def _got():
    import pandas as _pd
    o = monthly_summary(_pd.read_csv("/data/daily-fr.csv", parse_dates=["date"]))
    return {k.strftime("%Y-%m"): {"days": int(r["days"]), "cr": float(r["conversion_rate"]), "complete": bool(r["complete"])} for k, r in o.iterrows()}

def test_rate_from_totals():
    """Each month's conversion rate is orders ÷ sessions of the month, not a mean of daily rates."""
    got, ref = _got(), _ref()
    assert all(abs(got[m]["cr"] - ref[m]["cr"]) < 1e-12 for m in ref), [(m, got[m]["cr"], ref[m]["cr"]) for m in ref if abs(got[m]["cr"] - ref[m]["cr"]) >= 1e-12][:2]

def test_complete_months():
    """March 2026 (outage) and November 2026 (29 of 30 days) are flagged incomplete; the others are complete."""
    got, ref = _got(), _ref()
    assert {m: got[m]["complete"] for m in ref} == {m: ref[m]["complete"] for m in ref}
    assert got["2026-03"]["complete"] is False and got["2026-11"]["complete"] is False and got["2026-10"]["complete"] is True
`,
    wrong: [
      `import pandas as pd\n\ndef monthly_summary(df):\n    m = df.set_index("date").resample("MS")\n    out = m[["revenue", "orders", "sessions"]].sum()\n    out["conversion_rate"] = out["orders"] / out["sessions"]\n    out["days"] = m["orders"].count()\n    out["complete"] = out["days"] >= 28\n    return out.drop(columns="sessions")\n`,
    ],
    hints: ["Sum sessions too, then divide the monthly sums.", "out.index.days_in_month gives 28–31 for each month start.", "complete = days with data == days in the month."],
    docs: [["Mean of ratios vs ratio of totals", "Daily rates averaged give a quiet Tuesday as much weight as Black Friday."], ["resample(\"MS\")", "Calendar months labelled by their first day; .index.days_in_month tells their length."]],
    takeaway: "Totals first, ratio last; and say which months are still unfinished.",
    skill: "python.time-series-in-pandas.debug",
    objectives: { test_rate_from_totals: "python.pandas-aggregating.write" },
  },
  {
    id: "py5.review-dashboard",
    version: 1,
    kind: "questions",
    title: "Review a colleague's weekly dashboard",
    mobile: [],
    concepts: ["time-series-in-pandas", "statistical-tests-in-python", "charts-with-matplotlib", "data-validation", "automation-and-scheduling"],
    goal: "Eight claims in one dashboard: say which hold and why — the review you would give before it reaches the CEO.",
    instructions: ["A colleague's dashboard for the week of 23 November makes the claims below. For each, pick the most accurate review."],
    questions: [
      { id: "q_axis", prompt: "“Social CPA doubled” — the bar chart's axis starts at 30 €; CPA went from 34 € to 41 €.", options: ["Fine: it zooms on the change", "Misleading: bars must start at zero; the change is +21%, not ×2", "Fine if the title says “zoomed”", "Use a pie chart instead"], answer: 1, explain: "Bar lengths are read as values: a cut axis turns +21% into a visual doubling.", skill: "python.charts-with-matplotlib.interpret" },
      { id: "q_excluded", prompt: "“Revenue +12%” — the footnote says 40 refunded orders were removed this week but not last week.", options: ["Fine: refunds are not revenue", "The weeks are not computed the same way: apply the same rule to both, and state it", "Remove more orders to compensate", "Report both numbers without comment"], answer: 1, explain: "An exclusion rule must be the same on both sides of a comparison, and visible.", skill: "python.data-validation.interpret" },
      { id: "q_ctr", prompt: "“Average CTR 3.1%” — computed as the mean of the campaigns' CTRs.", options: ["Correct", "It weighs a 200-impression test like a 2-million campaign; use total clicks ÷ total impressions", "CTR cannot be averaged at all", "Use the median CTR instead, always"], answer: 1, explain: "The channel figure is a ratio of totals.", skill: "python.pandas-aggregating.interpret" },
      { id: "q_sig", prompt: "“The new banner is significantly better (p = 0.04)” — on 2,000 sessions, lift +0.1 point, interval −0.0 to +0.2.", options: ["Ship it", "Barely significant and tiny: check whether +0.1 point pays, and remember one test in twenty passes p < 0.05 by chance", "p = 0.04 means 96% chance it is better", "Not significant"], answer: 1, explain: "Significance is about chance, not value; a p-value is not the probability that the banner is better.", skill: "python.statistical-tests-in-python.interpret" },
      { id: "q_se", prompt: "“Basket value is very stable: SE = €0.90”.", options: ["Yes: baskets barely vary", "The SE measures how precisely the mean is known; baskets themselves can vary a lot (look at the SD)", "SE and SD are the same", "Stability needs a t-test"], answer: 1, explain: "SD describes the spread of baskets; SE the precision of their mean.", skill: "python.descriptive-statistics-in-python.interpret" },
      { id: "q_week", prompt: "“Orders −35% vs last week” — the export stops on Thursday.", options: ["A real drop", "Four days vs seven: compare complete weeks (or the same four days)", "Multiply by 7/4 and keep the claim", "Ignore Thursday"], answer: 1, explain: "Incomplete periods are compared only with periods of the same length.", skill: "python.time-series-in-pandas.interpret" },
      { id: "q_day", prompt: "“Record day: Sunday 25 October” — payments grouped by local day.", options: ["Nothing to check", "25 October 2026 had 25 hours in Paris (clocks went back): a part of the record is the extra hour", "Local days are always 24 hours", "Group by UTC day instead"], answer: 1, explain: "Daylight-saving days are 23 or 25 hours long: compare per hour or note it.", skill: "python.dates-and-times.interpret" },
      { id: "q_auto", prompt: "“The report runs automatically every Monday on my laptop.” It was missing twice this month.", options: ["The script is broken", "The laptop was probably asleep or off at that time: a local scheduler only runs when the computer is on; check the log, consider launchd or a run at login", "Cron does not work on laptops", "Switch to a paid cloud scheduler"], answer: 1, explain: "Local schedulers depend on the machine being awake; the log tells which runs happened.", skill: "python.automation-and-scheduling.interpret" },
    ],
    hints: ["Same rule on both sides?", "Totals or averages of ratios?", "Complete periods, real days?"],
    docs: [["Reviewing analysis", "Check the comparison (same rule, same length), the aggregation (totals), the uncertainty (interval, not p alone) and the picture (axis, units)."]],
    takeaway: "Most dashboard errors are comparisons that are not like for like.",
  },
];
