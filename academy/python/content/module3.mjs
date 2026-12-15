// Module 3 — Data analysis. Two parts:
//
// 1. MODULE3_FIRST_LOOK (available now): a first look at a real-looking
//    campaign export with the STANDARD LIBRARY (csv). It is a transition
//    towards pandas and says so: it is not a pandas activity.
// 2. PANDAS_DRAFT (not shown): the Campaign Performance Report with pandas
//    and matplotlib, written and specified but not offered — the scientific
//    stack is not yet available, measured and validated in the workspace
//    (PYTHON-WORKSPACE.md §5). Its expected figures come from
//    datasets/reference.py (standard library), so they are checked today.

import { CAMPAIGNS_CSV, CAMPAIGNS_EXPECTED } from "../datasets/campaigns-2026-q3.mjs";

const FILES = { "campaigns.csv": CAMPAIGNS_CSV };
const E = CAMPAIGNS_EXPECTED;

export const MODULE3_FIRST_LOOK = {
  id: "data-first-look",
  title: "Data analysis: a first look (standard library)",
  summary: "Profile a messy campaign export and compute channel KPIs with the csv module — the same questions pandas will answer in the next module.",
  recap: "On mobile: Pandas: reading data, cleaning and aggregating, the concepts. This part uses only Python's standard library (pandas is not available in the workspace yet); the next part will redo it with pandas and compare.",
  exercises: [
    {
      id: "py3.profile",
      version: 1,
      kind: "function",
      title: "Profile an export before trusting it",
      mobile: ["py-9", "py-data-1"],
      concepts: ["csv-and-json-stdlib", "data-validation", "dictionaries"],
      goal: "Count rows, empty cells per column and the channel spellings — before any calculation.",
      instructions: ["/data/campaigns.csv is a quarter of campaign results exported from a spreadsheet (a fictional shop).", "Write profile(path) returning a dictionary: \"rows\": the number of data rows; \"empty\": column → number of empty cells (after trimming spaces), for every column; \"channels\": the sorted list of the channel values exactly as written (spaces and case included).", "Print the profile and read it: what would you fix before computing anything?"],
      starter: `import csv


def profile(path):
    ...


print(profile("/data/campaigns.csv"))
`,
      solution: `import csv


def profile(path):
    with open(path, newline="", encoding="utf-8") as f:
        reader = csv.DictReader(f)
        rows = list(reader)
        columns = reader.fieldnames
    empty = {c: sum(1 for r in rows if not (r[c] or "").strip()) for c in columns}
    channels = sorted({r["channel"] for r in rows})
    return {"rows": len(rows), "empty": empty, "channels": channels}


print(profile("/data/campaigns.csv"))
`,
      files: FILES,
      tests: `import csv as _csv

def _expected(path):
    rows = list(_csv.DictReader(open(path, newline="", encoding="utf-8")))
    cols = list(rows[0])
    return {"rows": len(rows), "empty": {c: sum(1 for r in rows if not r[c].strip()) for c in cols}, "channels": sorted({r["channel"] for r in rows})}

def test_rows_and_empty_cells():
    """93 rows; empty cells counted per column (the TOTAL line has many)."""
    p = profile("/data/campaigns.csv")
    assert p["rows"] == 93, p["rows"]
    assert p["empty"] == _expected("/data/campaigns.csv")["empty"], p["empty"]

def test_channel_spellings():
    """The channel spellings are listed as written: 'social ' and 'SEARCH' show up."""
    ch = profile("/data/campaigns.csv")["channels"]
    assert "social " in ch and "SEARCH" in ch and "" in ch, ch

def test_new_file():
    """Another export (different at every test run)."""
    import random
    rnd = random.Random(SEED)
    rows = list(_csv.DictReader(open("/data/campaigns.csv", newline="", encoding="utf-8")))
    sample = rnd.sample(rows, 25)
    for r in sample:
        if rnd.random() < 0.2:
            r[rnd.choice(list(r))] = rnd.choice(["", "  "])
    with open("/data/other.csv", "w", newline="", encoding="utf-8") as f:
        w = _csv.DictWriter(f, fieldnames=list(rows[0])); w.writeheader(); w.writerows(sample)
    assert profile("/data/other.csv") == _expected("/data/other.csv")
`,
      wrong: [`import csv\n\ndef profile(path):\n    rows = list(csv.DictReader(open(path)))\n    return {"rows": len(rows), "empty": {c: sum(1 for r in rows if r[c] == "") for c in rows[0]}, "channels": sorted({r["channel"].strip().title() for r in rows})}\n`],
      hints: ["csv.DictReader gives the column names in reader.fieldnames.", "A cell of spaces is empty too: test (value or \"\").strip().", "A set of r[\"channel\"] keeps every spelling once; sorted() turns it into a list."],
      docs: [["Profiling", "Rows, empty cells per column and the distinct values of a category column: the three checks to run on any export."]],
      takeaway: "Five spellings of four channels and a TOTAL line: profiling first avoids reporting nonsense with confidence.",
      skill: "python.data-validation.write",
    },
    {
      id: "py3.channel-kpis",
      version: 1,
      kind: "function",
      title: "Channel KPIs from a messy export",
      mobile: ["py-10", "py-11", "py-data-1"],
      concepts: ["data-validation", "csv-and-json-stdlib", "dictionaries", "arithmetic-operators"],
      goal: "Apply written cleaning rules, then aggregate by channel — the result a pandas version must also reach.",
      instructions: [
        "Write channel_kpis(path) returning channel → {spend, impressions, clicks, conversions, revenue, ctr, conversion_rate, cpa, roas}, following these rules:",
        "1. Drop the TOTAL line (campaign \"TOTAL\") and exact duplicate rows (keep the first). 2. Channel: trimmed and capitalised (\"social \" → \"Social\"). 3. Amounts like \"€1 204,50\" are read (your parse_amount from Module 2). 4. Leave out a row whose spend, conversions or revenue is missing or unreadable, whose spend is negative, or whose conversions exceed its clicks.",
        "5. CTR % = clicks ÷ impressions × 100; conversion rate % = conversions ÷ clicks × 100; CPA = spend ÷ conversions; ROAS = revenue ÷ spend; spend and revenue totals and every ratio rounded to 2 decimals at the end (not row by row).",
      ],
      starter: `import csv


def parse_amount(text):
    t = (text or "").replace("\\u00a0", "").replace(" ", "").removeprefix("€")
    if t.count(",") == 1 and "." not in t:
        t = t.replace(",", ".")
    return float(t)


def channel_kpis(path):
    ...


for channel, k in channel_kpis("/data/campaigns.csv").items():
    print(channel, k)
`,
      solution: `import csv


def parse_amount(text):
    t = (text or "").replace("\\u00a0", "").replace(" ", "").removeprefix("€")
    if t.count(",") == 1 and "." not in t:
        t = t.replace(",", ".")
    return float(t)


def channel_kpis(path):
    with open(path, newline="", encoding="utf-8") as f:
        raw = list(csv.DictReader(f))
    seen, totals = set(), {}
    for r in raw:
        key = tuple(r.values())
        if r["campaign"].strip().upper() == "TOTAL" or key in seen:
            continue
        seen.add(key)
        try:
            spend, revenue = parse_amount(r["spend"]), parse_amount(r["revenue"])
            conversions, clicks = int(r["conversions"]), int(r["clicks"])
        except ValueError:
            continue
        if spend < 0 or conversions > clicks:
            continue
        t = totals.setdefault(r["channel"].strip().capitalize(), {"spend": 0.0, "impressions": 0, "clicks": 0, "conversions": 0, "revenue": 0.0})
        t["spend"] += spend
        t["impressions"] += int(r["impressions"])
        t["clicks"] += clicks
        t["conversions"] += conversions
        t["revenue"] += revenue
    out = {}
    for ch in sorted(totals):
        t = totals[ch]
        out[ch] = {
            "spend": round(t["spend"], 2), "impressions": t["impressions"], "clicks": t["clicks"], "conversions": t["conversions"], "revenue": round(t["revenue"], 2),
            "ctr": round(t["clicks"] / t["impressions"] * 100, 2), "conversion_rate": round(t["conversions"] / t["clicks"] * 100, 2),
            "cpa": round(t["spend"] / t["conversions"], 2) if t["conversions"] else None, "roas": round(t["revenue"] / t["spend"], 2) if t["spend"] else None,
        }
    return out


for channel, k in channel_kpis("/data/campaigns.csv").items():
    print(channel, k)
`,
      files: FILES,
      tests: `EXPECTED = ${JSON.stringify(E.channels).replace(/null/g, "None")}

def test_channels():
    """Five channels, spelled consistently (no 'social ' or 'SEARCH')."""
    assert sorted(channel_kpis("/data/campaigns.csv")) == sorted(EXPECTED), sorted(channel_kpis("/data/campaigns.csv"))

def test_search_and_social():
    """Search and Social match the reference figures (rows left out as the rules say)."""
    got = channel_kpis("/data/campaigns.csv")
    for ch in ["Search", "Social"]:
        assert got[ch] == EXPECTED[ch], f"{ch}: expected {EXPECTED[ch]}, got {got[ch]}"

def test_all_channels():
    """Every channel matches the reference (datasets/reference.py)."""
    got = channel_kpis("/data/campaigns.csv")
    bad = [ch for ch in EXPECTED if got.get(ch) != EXPECTED[ch]]
    assert not bad, f"different from the reference for: {bad}"

def test_order_does_not_matter():
    """The same rows in another order give the same result (different at every test run)."""
    import random, csv as _csv
    rnd = random.Random(SEED)
    rows = list(_csv.DictReader(open("/data/campaigns.csv", newline="", encoding="utf-8")))
    rnd.shuffle(rows)
    with open("/data/shuffled.csv", "w", newline="", encoding="utf-8") as f:
        w = _csv.DictWriter(f, fieldnames=list(rows[0])); w.writeheader(); w.writerows(rows)
    assert channel_kpis("/data/shuffled.csv") == EXPECTED
`,
      wrong: [
        `import csv\n\ndef channel_kpis(path):\n    out = {}\n    for r in csv.DictReader(open(path)):\n        if r["campaign"] == "TOTAL":\n            continue\n        try:\n            s = float(r["spend"]); c = int(r["conversions"]); v = float(r["revenue"])\n        except ValueError:\n            continue\n        t = out.setdefault(r["channel"].strip().capitalize(), {"spend": 0.0, "impressions": 0, "clicks": 0, "conversions": 0, "revenue": 0.0})\n        t["spend"] += s; t["impressions"] += int(r["impressions"]); t["clicks"] += int(r["clicks"]); t["conversions"] += c; t["revenue"] += v\n    for t in out.values():\n        t.update(spend=round(t["spend"], 2), revenue=round(t["revenue"], 2), ctr=round(t["clicks"] / t["impressions"] * 100, 2), conversion_rate=round(t["conversions"] / t["clicks"] * 100, 2), cpa=round(t["spend"] / t["conversions"], 2), roas=round(t["revenue"] / t["spend"], 2))\n    return dict(sorted(out.items()))\n`,
      ],
      hints: ["Keep a set of tuple(row.values()) to skip exact duplicates; skip campaign \"TOTAL\".", "Wrap the conversions in one try / except ValueError: one unreadable value leaves the row out.", "Add up totals per channel first; compute CTR, CPA and ROAS from the totals at the end."],
      docs: [["Ratios of totals", "A channel's CPA is total spend ÷ total conversions — not the average of the rows' CPAs."], ["Why these rules", "Leaving a row out is visible and reversible; guessing a sign or a missing value is not. Report what you left out."]],
      takeaway: "Rules written before the analysis make the result reproducible — and comparable with the pandas version.",
      skill: "python.data-validation.write",
      objectives: { test_all_channels: "python.dictionaries.write", test_order_does_not_matter: "python.dictionaries.write" },
    },
  ],
};

// ---------- Campaign Performance Report with pandas: prepared, not offered ----------
export const PANDAS_DRAFT = {
  status: "draft — not offered until pandas and matplotlib are available, measured and validated in the workspace",
  requires: ["pandas", "matplotlib"],
  project: "campaign-performance-report",
  dataset: "campaigns.csv (datasets/campaigns-2026-q3.csv)",
  expected: "datasets/campaigns-2026-q3.expected.json (standard-library reference)",
  steps: [
    { id: "py3.pd-read", title: "Read and inspect", skill: "python.pandas-reading-data.write", does: "pd.read_csv, df.shape, df.dtypes, df.isna().sum(), df['channel'].value_counts(dropna=False)", check: "93 rows, 8 columns; spend and revenue read as text because of '€1 204,50' and 'n/a'." },
    { id: "py3.pd-clean", title: "Clean with written rules", skill: "python.pandas-cleaning.write", does: "drop the TOTAL line and duplicates (drop_duplicates), normalise channel (str.strip().str.capitalize()), parse dates (two formats), parse amounts (apply parse_amount), flag excluded rows in a problems table", check: `${E.rows_used} rows used, ${E.problems.length} rows excluded with their reason.` },
    { id: "py3.pd-aggregate", title: "KPIs by channel", skill: "python.pandas-aggregating.write", does: "groupby('channel').agg(...), then CTR, conversion rate, CPA and ROAS from the totals", check: "Equal to the reference for every channel (the same figures as py3.channel-kpis)." },
    { id: "py3.pd-chart", title: "Charts that tell the truth", skill: "python.charts-with-matplotlib.write", does: "a bar chart of CPA by channel (axis from zero, labelled), a weekly spend line; saved as PNG", check: "Image produced; axis starts at zero; title and units present (checked on the figure object, not by looking)." },
    { id: "py3.pd-report", title: "Conclusion and export", skill: "python.data-validation.write", does: "a short written conclusion (which channels to scale, keep or cut, what was excluded and why); export of the script, the cleaned CSV and the charts", check: "Assessed with a review grid (never scored automatically)." },
  ],
  grid: [
    "states the cleaning rules and how many rows each rule removed;",
    "computes ratios from totals, not averages of ratios;",
    "charts start at zero, have titles and units;",
    "the conclusion separates what the data shows from what it cannot show (no attribution, one quarter);",
    "recommends an action per channel with its main figure;",
    "the exported script reproduces the figures on another computer.",
  ],
};
