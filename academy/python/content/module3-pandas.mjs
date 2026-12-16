// Module 3, part 2 — Data analysis with pandas (Forge tranche 4).
//
// Offered only because the scientific stack (pandas, matplotlib) now loads
// in the workspace and is measured and checked in CI (PYTHON-WORKSPACE.md
// §5). The packages are downloaded the first time code imports them — never
// by the Finance Lab or the earlier modules.
//
// Every expected figure is checked against an independent standard-library
// reference: datasets/reference.py (and its JavaScript recomputation), and,
// for tests on new data, the same rules re-implemented inside the tests
// with the csv module.

import { CAMPAIGNS_CSV, CAMPAIGNS_EXPECTED } from "../datasets/campaigns-2026-q3.mjs";

const FILES = { "campaigns.csv": CAMPAIGNS_CSV };
const E = CAMPAIGNS_EXPECTED;
const PY = (x) => JSON.stringify(x).replace(/null/g, "None").replace(/true/g, "True").replace(/false/g, "False");

// Independent reference (standard library) used by the tests, plus a
// generator of other exports with the same kinds of defects (SEED).
const REFERENCE = String.raw`
import csv as _csv, random as _random

def _amount(t):
    t = (t or "").replace(" ", "").replace(" ", "").removeprefix("€")
    if t.count(",") == 1 and "." not in t:
        t = t.replace(",", ".")
    return float(t)

def _reference(path):
    raw = list(_csv.DictReader(open(path, newline="", encoding="utf-8")))
    rows, seen, removed = [], set(), {"total_line": 0, "duplicates": 0}
    for r in raw:
        if r["campaign"].strip().upper() == "TOTAL":
            removed["total_line"] += 1; continue
        k = tuple(r.values())
        if k in seen:
            removed["duplicates"] += 1; continue
        seen.add(k); rows.append(r)
    corrected = {"channel": 0, "date": 0, "spend": 0, "revenue": 0}
    kept, problems, by = [], [], {}
    for r in rows:
        ch = r["channel"].strip().capitalize()
        corrected["channel"] += ch != r["channel"]
        corrected["date"] += "/" in r["date"]
        why, vals = [], {}
        for col in ("spend", "revenue"):
            try:
                vals[col] = _amount(r[col])
                try:
                    float(r[col])
                except ValueError:
                    corrected[col] += 1
            except ValueError:
                why.append("missing " + col)
        try:
            conv = int(r["conversions"])
        except ValueError:
            conv = None; why.append("missing conversions")
        if "spend" in vals and vals["spend"] < 0: why.append("negative spend")
        if conv is not None and conv > int(r["clicks"]): why.append("conversions exceed clicks")
        if why:
            problems.append((r["campaign"], ch, sorted(why))); continue
        kept.append(r)
        t = by.setdefault(ch, [0.0, 0, 0, 0, 0.0])
        t[0] += vals["spend"]; t[1] += int(r["impressions"]); t[2] += int(r["clicks"]); t[3] += conv; t[4] += vals["revenue"]
    kpis = {ch: {"spend": round(t[0], 2), "impressions": t[1], "clicks": t[2], "conversions": t[3], "revenue": round(t[4], 2),
                 "ctr": round(t[2] / t[1] * 100, 2), "conversion_rate": round(t[3] / t[2] * 100, 2),
                 "cpa": round(t[0] / t[3], 2), "roas": round(t[4] / t[0], 2)} for ch, t in sorted(by.items())}
    return {"rows_in": len(raw), "removed": removed, "corrected": corrected, "excluded": len(problems), "rows_used": len(kept), "problems": problems, "kpis": kpis}

def _variant(seed, path="/data/variant.csv"):
    """Another export: other rows, other amounts, the same kinds of defects."""
    rnd = _random.Random(seed)
    base = [r for r in _csv.DictReader(open("/data/campaigns.csv", newline="", encoding="utf-8")) if r["campaign"] != "TOTAL"]
    good = []
    for r in base:
        try:
            s, v, c = float(r["spend"]), float(r["revenue"]), int(r["conversions"])
        except ValueError:
            continue
        if s >= 0 and c <= int(r["clicks"]) and "/" not in r["date"] and r["channel"] == r["channel"].strip().capitalize():
            good.append(dict(r))
    rows = rnd.sample(good, 30)
    for r in rows:
        f = rnd.uniform(0.5, 1.8)
        r["spend"] = f"{float(r['spend']) * f:.2f}"; r["revenue"] = f"{float(r['revenue']) * rnd.uniform(0.4, 2.2):.2f}"
    rows[1]["channel"] = rows[1]["channel"].upper()
    rows[2]["channel"] = " " + rows[2]["channel"].lower() + " "
    y, m, d = rows[3]["date"].split("-"); rows[3]["date"] = f"{d}/{m}/{y}"
    whole, cents = f"{float(rows[4]['spend']):.2f}".split(".")
    rows[4]["spend"] = "€" + (whole[:-3] + " " + whole[-3:] if len(whole) > 3 else whole) + "," + cents
    rows[5]["conversions"] = ""
    rows[6]["spend"] = "-" + rows[6]["spend"]
    rows[7]["revenue"] = "n/a"
    rows[8]["conversions"] = str(int(rows[8]["clicks"]) + rnd.randint(1, 50))
    rows.insert(rnd.randint(10, 25), dict(rows[rnd.randint(10, 20)]))
    rows.append({"date": "", "campaign": "TOTAL", "channel": "", "spend": "", "impressions": "", "clicks": "", "conversions": "", "revenue": ""})
    with open(path, "w", newline="", encoding="utf-8") as f:
        w = _csv.DictWriter(f, fieldnames=list(base[0])); w.writeheader(); w.writerows(rows)
    return path
`;

// The cleaning step, as given to later exercises (the solution of py3.pd-clean).
const CLEAN = String.raw`import pandas as pd


def parse_amount(text):
    t = text.replace(" ", "").replace(" ", "").removeprefix("€")
    if t.count(",") == 1 and "." not in t:
        t = t.replace(",", ".")
    return float(t)


def safe(parse):
    def parse_or_none(text):
        try:
            return parse(text)
        except ValueError:
            return None
    return parse_or_none


def parse_date(text):
    t = text.strip()
    if "/" in t:
        d, m, y = t.split("/")
        t = f"{y}-{int(m):02d}-{int(d):02d}"
    return t


def clean(df):
    """Returns (kept, anomalies, report). Nothing is guessed: unreadable or
    impossible rows are excluded and listed with their reason."""
    report = {"rows_in": len(df), "removed": {}, "corrected": {}, "excluded": 0}
    total = df["campaign"].str.strip().str.upper() == "TOTAL"
    df = df[~total]
    report["removed"]["total_line"] = int(total.sum())
    dup = df.duplicated()
    df = df[~dup].copy()
    report["removed"]["duplicates"] = int(dup.sum())
    channel = df["channel"].str.strip().str.capitalize()
    report["corrected"]["channel"] = int((channel != df["channel"]).sum())
    df["channel"] = channel
    dates = df["date"].map(parse_date)
    report["corrected"]["date"] = int((dates != df["date"]).sum())
    df["date"] = dates
    for col in ["spend", "revenue"]:
        values = df[col].map(safe(parse_amount))
        plain = df[col].map(safe(float))
        report["corrected"][col] = int((values.notna() & plain.isna()).sum())
        df[col] = values
    df["conversions"] = df["conversions"].map(safe(int))
    df["impressions"] = df["impressions"].astype(int)
    df["clicks"] = df["clicks"].astype(int)
    problems = pd.Series("", index=df.index)
    problems[df["spend"].isna()] += "missing spend; "
    problems[df["spend"] < 0] += "negative spend; "
    problems[df["conversions"].isna()] += "missing conversions; "
    problems[df["revenue"].isna()] += "missing revenue; "
    problems[df["conversions"] > df["clicks"]] += "conversions exceed clicks; "
    bad = problems != ""
    anomalies = df[bad].assign(problems=problems[bad].str.rstrip("; "))
    report["excluded"] = int(bad.sum())
    kept = df[~bad].copy()
    kept["conversions"] = kept["conversions"].astype(int)
    report["rows_used"] = len(kept)
    return kept, anomalies, report
`;

const KPIS = String.raw`def channel_kpis(df):
    """KPIs per channel, computed from the totals (never a mean of ratios)."""
    t = df.groupby("channel")[["spend", "impressions", "clicks", "conversions", "revenue"]].sum()
    t["ctr"] = t["clicks"] / t["impressions"] * 100
    t["conversion_rate"] = t["conversions"] / t["clicks"] * 100
    t["cpa"] = t["spend"] / t["conversions"]
    t["roas"] = t["revenue"] / t["spend"]
    return t.round(2)
`;

const READ = `df = pd.read_csv("/data/campaigns.csv", dtype=str, keep_default_na=False)`;

export const MODULE3_PANDAS = {
  id: "data-pandas",
  title: "Data analysis with pandas",
  summary: "Load, inspect, clean, aggregate and chart the same campaign export with pandas — and check that the figures match the standard-library analysis.",
  recap: "On mobile: Pandas: reading data, cleaning and aggregating, analyzing, and the concepts. The first run downloads pandas and matplotlib once (about 8 MB for pandas and NumPy, 10 MB more for matplotlib, measured on the packages); the Finance Lab and the earlier modules never do.",
  requires: ["pandas", "matplotlib"],
  exercises: [
    {
      id: "py3.pd-load",
      version: 1,
      kind: "function",
      requires: ["pandas"],
      timeoutMs: 30000,
      title: "Load and inspect with pandas",
      mobile: ["py-9", "py-data-1"],
      concepts: ["pandas-reading-data", "data-validation"],
      goal: "Read the export as text, then describe it: shape, empty cells, channel spellings.",
      instructions: [
        "Write load(path): pd.read_csv with every column read as text (dtype=str) and keep_default_na=False, so that an empty cell stays \"\" instead of becoming NaN and \"n/a\" is kept as written. Cleaning decides later what each value means.",
        "Write inspect(df) returning a dictionary: \"rows\" and \"columns\" (df.shape), \"empty\": column → number of cells that are empty after stripping spaces, \"channels\": channel spelling → count (value_counts, as a plain dict).",
        "Then compare with what pd.read_csv(path) does by default (no options): which columns become numbers, which stay text, and why?",
      ],
      starter: `import pandas as pd


def load(path):
    ...


def inspect(df):
    ...


df = load("/data/campaigns.csv")
print(inspect(df))
`,
      solution: `import pandas as pd


def load(path):
    return pd.read_csv(path, dtype=str, keep_default_na=False)


def inspect(df):
    rows, columns = df.shape
    empty = {c: int((df[c].str.strip() == "").sum()) for c in df.columns}
    channels = {k: int(v) for k, v in df["channel"].value_counts().items()}
    return {"rows": rows, "columns": columns, "empty": empty, "channels": channels}


df = load("/data/campaigns.csv")
print(inspect(df))
`,
      files: FILES,
      tests: `${REFERENCE}
def _expected(path):
    rows = list(_csv.DictReader(open(path, newline="", encoding="utf-8")))
    cols = list(rows[0])
    channels = {}
    for r in rows:
        channels[r["channel"]] = channels.get(r["channel"], 0) + 1
    return {"rows": len(rows), "columns": len(cols), "empty": {c: sum(1 for r in rows if not r[c].strip()) for c in cols}, "channels": channels}

def test_text_kept_as_written():
    """Every value is read as text: '' stays '', 'n/a' and '€1 204,50' are kept as written."""
    df = load("/data/campaigns.csv")
    assert df.shape == (93, 8), df.shape
    assert all(isinstance(v, str) for c in df.columns for v in df[c]), "some values are not text (NaN or numbers): use dtype=str and keep_default_na=False"
    assert "n/a" in set(df["revenue"]) and "€1 204,50" in set(df["spend"])

def test_profile():
    """Shape, empty cells and channel spellings match the file."""
    p = inspect(load("/data/campaigns.csv"))
    assert p == _expected("/data/campaigns.csv"), p

def test_other_export():
    """Another export with the same kinds of defects (different at every test run)."""
    path = _variant(SEED)
    p = inspect(load(path))
    assert p == _expected(path), p
`,
      wrong: [
        `import pandas as pd\n\ndef load(path):\n    return pd.read_csv(path)\n\ndef inspect(df):\n    rows, columns = df.shape\n    return {"rows": rows, "columns": columns, "empty": {c: int(df[c].isna().sum()) for c in df.columns}, "channels": {k: int(v) for k, v in df["channel"].value_counts().items()}}\n`,
        `import pandas as pd\n\ndef load(path):\n    return pd.read_csv(path, dtype=str, keep_default_na=False)\n\ndef inspect(df):\n    return {"rows": 93, "columns": 8, "empty": {}, "channels": {}}\n`,
      ],
      hints: [
        "pd.read_csv(path, dtype=str, keep_default_na=False): without keep_default_na=False, pandas turns '', 'n/a', 'NA'… into NaN — even with dtype=str.",
        "df[c].str.strip() == \"\" gives True/False per row; .sum() counts the True values. Convert with int() for a plain number.",
        "df[\"channel\"].value_counts() is a Series; {k: int(v) for k, v in ….items()} turns it into a plain dict.",
      ],
      docs: [
        ["pd.read_csv", "Reads a CSV into a DataFrame. By default it guesses types and turns '', 'NA', 'n/a', 'null'… into NaN (missing)."],
        ["dtype=str, keep_default_na=False", "Everything as text, nothing turned into NaN: what the file says, exactly. You decide what is missing when you clean."],
        ["df.shape, df.dtypes, df.isna().sum()", "Rows and columns; the type of each column; missing values per column."],
        ["Series.value_counts()", "How many times each value appears (dropna=False to count missing values too)."],
      ],
      takeaway: "Look before you compute: read the file as it is, then decide what each odd value means.",
      skill: "python.pandas-reading-data.write",
      objectives: { test_other_export: "python.data-validation.write" },
    },
    {
      id: "py3.pd-clean",
      version: 1,
      kind: "function",
      requires: ["pandas"],
      timeoutMs: 30000,
      title: "Clean with written rules",
      mobile: ["py-10", "py-data-1"],
      concepts: ["pandas-cleaning", "data-validation"],
      goal: "Remove, correct or exclude each odd row — by a written rule — and report how many rows each rule touched.",
      instructions: [
        "Rules (the same as the standard-library analysis): 1. Remove the TOTAL line and exact duplicate rows (keep the first). 2. Correct channel spellings (strip, capitalize), DD/MM/YYYY dates (→ YYYY-MM-DD) and amounts written like \"€1 204,50\". 3. Exclude, and list with the reason, rows whose spend, conversions or revenue is missing or unreadable, whose spend is negative, or whose conversions exceed clicks. 4. Keep the rest.",
        "Write clean(df) returning (kept, anomalies, report): kept is the cleaned DataFrame (spend and revenue as floats, impressions, clicks and conversions as integers); anomalies holds the excluded rows with a \"problems\" column (reasons separated by \"; \"); report is {\"rows_in\", \"removed\": {\"total_line\", \"duplicates\"}, \"corrected\": {\"channel\", \"date\", \"spend\", \"revenue\"}, \"excluded\", \"rows_used\"}.",
        "The data arrive as text (from py3.pd-load). parse_amount is given.",
      ],
      starter: `import pandas as pd


def parse_amount(text):
    t = text.replace("\\u00a0", "").replace(" ", "").removeprefix("€")
    if t.count(",") == 1 and "." not in t:
        t = t.replace(",", ".")
    return float(t)


def clean(df):
    report = {"rows_in": len(df), "removed": {}, "corrected": {}, "excluded": 0}
    # 1. Remove the TOTAL line, then exact duplicates.
    # 2. Correct channel, date, spend and revenue (count each correction).
    # 3. Exclude impossible or unreadable rows (keep them in anomalies, with the reason).
    ...
    return kept, anomalies, report


${READ}
kept, anomalies, report = clean(df)
print(report)
print(anomalies[["date", "campaign", "channel", "problems"]])
`,
      solution: `${CLEAN}

${READ}
kept, anomalies, report = clean(df)
print(report)
print(anomalies[["date", "campaign", "channel", "problems"]])
`,
      files: FILES,
      tests: `${REFERENCE}
def _run(path):
    import pandas as _pd
    return clean(_pd.read_csv(path, dtype=str, keep_default_na=False))

def _summary(ref):
    return {k: ref[k] for k in ("rows_in", "removed", "corrected", "excluded", "rows_used")}

def test_report():
    """The report counts what each rule removed, corrected and excluded."""
    kept, anomalies, report = _run("/data/campaigns.csv")
    assert report == _summary(_reference("/data/campaigns.csv")), report

def test_kept_and_anomalies():
    """${E.rows_used} rows kept, with numbers as numbers; ${E.problems.length} rows excluded, each with its reason."""
    kept, anomalies, report = _run("/data/campaigns.csv")
    assert len(kept) == ${E.rows_used} and len(anomalies) == ${E.problems.length}, (len(kept), len(anomalies))
    assert sorted(kept["channel"].unique()) == ["Affiliates", "Display", "Email", "Search", "Social"], sorted(kept["channel"].unique())
    assert kept["spend"].dtype.kind == "f" and kept["conversions"].dtype.kind == "i", (kept["spend"].dtype, kept["conversions"].dtype)
    assert kept["date"].str.fullmatch(r"\\d{4}-\\d{2}-\\d{2}").all(), "some dates are not YYYY-MM-DD"
    got = sorted((r.campaign, r.channel, sorted(r.problems.split("; "))) for r in anomalies.itertuples())
    assert got == sorted(_reference("/data/campaigns.csv")["problems"]), got

def test_other_export():
    """Another export with the same kinds of defects (different at every test run)."""
    path = _variant(SEED)
    kept, anomalies, report = _run(path)
    ref = _reference(path)
    assert report == _summary(ref), report
    assert len(kept) == ref["rows_used"]
`,
      wrong: [
        // Drops every odd row instead of correcting what can be read.
        `import pandas as pd\n\ndef clean(df):\n    report = {"rows_in": len(df), "removed": {}, "corrected": {"channel": 0, "date": 0, "spend": 0, "revenue": 0}}\n    total = df["campaign"] == "TOTAL"\n    df = df[~total]\n    report["removed"]["total_line"] = int(total.sum())\n    dup = df.duplicated()\n    df = df[~dup].copy()\n    report["removed"]["duplicates"] = int(dup.sum())\n    for c in ["spend", "revenue"]:\n        df[c] = pd.to_numeric(df[c], errors="coerce")\n    df["conversions"] = pd.to_numeric(df["conversions"], errors="coerce")\n    df["clicks"] = df["clicks"].astype(int); df["impressions"] = df["impressions"].astype(int)\n    bad = df[["spend", "revenue", "conversions"]].isna().any(axis=1) | (df["spend"] < 0) | (df["conversions"] > df["clicks"])\n    anomalies = df[bad].assign(problems="unreadable")\n    kept = df[~bad].copy()\n    report["excluded"] = int(bad.sum()); report["rows_used"] = len(kept)\n    return kept, anomalies, report\n`,
      ],
      hints: [
        "Remove first: df[df[\"campaign\"].str.strip().str.upper() != \"TOTAL\"], then df.duplicated() marks repeats of an earlier row.",
        "To count corrections, compare before and after: (new != old).sum(). For amounts, a value is 'corrected' when parse_amount reads it but float() alone does not.",
        "Build a Series of reasons with pd.Series(\"\", index=df.index), add text where each condition is true, then bad = reasons != \"\".",
      ],
      docs: [
        ["df.duplicated()", "True for a row equal to an earlier one (keep=\"first\")."],
        ["Series.str.strip(), .str.capitalize()", "String methods applied to every value of a text column."],
        ["Series.map(f)", "Applies f to each value. A function that returns None on ValueError turns unreadable values into missing ones."],
        ["pd.to_numeric(…, errors=\"coerce\")", "Quick, but turns \"€1 204,50\" into NaN without telling you: a value you could have read is lost."],
        ["Removed, corrected, excluded", "Removed: not data (TOTAL line, duplicates). Corrected: same value, better written. Excluded: cannot be trusted — kept aside and reported, never guessed."],
      ],
      takeaway: "A cleaning step you can audit says, for each rule, how many rows it touched.",
      skill: "python.pandas-cleaning.write",
      objectives: { test_kept_and_anomalies: "python.data-validation.write" },
    },
    {
      id: "py3.pd-kpis",
      version: 1,
      kind: "function",
      requires: ["pandas"],
      timeoutMs: 30000,
      title: "KPIs by channel, from the totals",
      mobile: ["py-10", "py-11"],
      concepts: ["pandas-aggregating"],
      goal: "Group by channel, add up, then compute CTR, conversion rate, CPA and ROAS from the totals.",
      instructions: [
        "clean() from the previous step is given. Write channel_kpis(df) returning a DataFrame indexed by channel with the columns spend, impressions, clicks, conversions, revenue (totals), then ctr and conversion_rate (in %), cpa and roas — computed from the totals and rounded to 2 decimals at the end.",
        "Why not the mean of each row's CPA? Print df.assign(cpa=df.spend / df.conversions).groupby(\"channel\")[\"cpa\"].mean() next to your result and compare Search.",
      ],
      starter: `${CLEAN}

def channel_kpis(df):
    ...


${READ}
kept, anomalies, report = clean(df)
print(channel_kpis(kept))
`,
      solution: `${CLEAN}

${KPIS}

${READ}
kept, anomalies, report = clean(df)
print(channel_kpis(kept))
`,
      files: FILES,
      tests: `${REFERENCE}
EXPECTED = ${PY(E.channels)}

def _kpis(path):
    import pandas as _pd
    kept, _, _ = clean(_pd.read_csv(path, dtype=str, keep_default_na=False))
    t = channel_kpis(kept)
    cols = ["spend", "impressions", "clicks", "conversions", "revenue", "ctr", "conversion_rate", "cpa", "roas"]
    missing = [c for c in cols if c not in t.columns]
    assert not missing, f"missing columns: {missing}"
    return {ch: {c: (float(t.loc[ch, c]) if c not in ("impressions", "clicks", "conversions") else int(t.loc[ch, c])) for c in cols} for ch in t.index}

def test_reference_figures():
    """Every channel equals the standard-library reference (datasets/reference.py)."""
    got = _kpis("/data/campaigns.csv")
    assert sorted(got) == sorted(EXPECTED), sorted(got)
    bad = {ch: got[ch] for ch in EXPECTED if got[ch] != EXPECTED[ch]}
    assert not bad, f"different from the reference: {bad}"

def test_ratios_of_totals():
    """Search CPA is total spend ÷ total conversions (${E.channels.Search.cpa}), not a mean of row CPAs."""
    assert _kpis("/data/campaigns.csv")["Search"]["cpa"] == ${E.channels.Search.cpa}

def test_other_export():
    """Another export (different at every test run): same rules, same figures as the reference."""
    path = _variant(SEED)
    got, ref = _kpis(path), _reference(path)["kpis"]
    assert sorted(got) == sorted(ref), sorted(got)
    # Sums done in another order can differ in the last digit once rounded:
    # one cent (or 0.01 point) is tolerated, nothing more.
    bad = [(ch, c, got[ch][c], ref[ch][c]) for ch in ref for c in ref[ch] if abs(got[ch][c] - ref[ch][c]) > 0.0100001]
    assert not bad, f"different from the reference (channel, column, yours, reference): {bad[:3]}"
`,
      wrong: [
        `${CLEAN}\n\ndef channel_kpis(df):\n    d = df.assign(ctr=df.clicks / df.impressions * 100, conversion_rate=df.conversions / df.clicks * 100, cpa=df.spend / df.conversions, roas=df.revenue / df.spend)\n    sums = d.groupby("channel")[["spend", "impressions", "clicks", "conversions", "revenue"]].sum()\n    means = d.groupby("channel")[["ctr", "conversion_rate", "cpa", "roas"]].mean()\n    return sums.join(means).round(2)\n`,
        `${CLEAN}\n\ndef channel_kpis(df):\n    t = df.groupby("channel")[["spend", "impressions", "clicks", "conversions", "revenue"]].sum().round(0)\n    t["ctr"] = t["clicks"] / t["impressions"] * 100\n    t["conversion_rate"] = t["conversions"] / t["clicks"] * 100\n    t["cpa"] = t["spend"] / t["conversions"]\n    t["roas"] = t["revenue"] / t["spend"]\n    return t.round(2)\n`,
      ],
      hints: [
        "df.groupby(\"channel\")[[…five columns…]].sum() gives one row of totals per channel.",
        "Add the ratios as new columns of that table: t[\"cpa\"] = t[\"spend\"] / t[\"conversions\"].",
        "Round once, at the end (t.round(2)): rounding the totals first changes the ratios.",
      ],
      docs: [
        ["df.groupby(col)[cols].sum()", "One row per value of col, with the sum of each column."],
        ["Ratio of totals", "A channel's CPA = its total spend ÷ its total conversions. The mean of row CPAs gives a small campaign as much weight as a large one."],
        ["DataFrame.round(2)", "Rounds every number column."],
      ],
      takeaway: "Aggregate first, divide last: the only way the channel figure means what it says.",
      skill: "python.pandas-aggregating.write",
    },
    {
      id: "py3.pd-chart",
      version: 1,
      kind: "program",
      requires: ["pandas", "matplotlib"],
      timeoutMs: 40000,
      title: "A chart that tells the truth",
      mobile: ["py-11"],
      concepts: ["charts-with-matplotlib"],
      goal: "Draw CPA by channel as a bar chart: sorted, axis from zero, title and unit.",
      instructions: [
        "clean() and channel_kpis() are given. Draw one bar chart of CPA by channel, from the cheapest to the most expensive, with plt.bar (or Series.plot.bar).",
        "Bars must start at zero (a cut axis exaggerates differences), the chart needs a title and a y-axis label with the unit (€).",
        "The workspace shows the figure under the console as a picture. On your computer, plt.savefig(\"cpa_by_channel.png\") saves it.",
      ],
      starter: `import matplotlib.pyplot as plt
${CLEAN}

${KPIS}

${READ}
kept, anomalies, report = clean(df)
kpis = channel_kpis(kept)

# Your chart: CPA by channel, sorted, from zero, with a title and the unit.
`,
      solution: `import matplotlib.pyplot as plt
${CLEAN}

${KPIS}

${READ}
kept, anomalies, report = clean(df)
kpis = channel_kpis(kept)

cpa = kpis["cpa"].sort_values()
fig, ax = plt.subplots(figsize=(6, 3.5))
ax.bar(cpa.index, cpa.values, color="#3b6ea5")
ax.set_ylim(bottom=0)
ax.set_title("Cost per acquisition by channel, Q3 2026")
ax.set_ylabel("CPA (€)")
for x, v in zip(cpa.index, cpa.values):
    ax.annotate(f"{v:.2f}", (x, v), ha="center", va="bottom", fontsize=8)
fig.tight_layout()
`,
      files: FILES,
      tests: `EXPECTED_CPA = ${PY(Object.fromEntries(Object.entries(E.channels).map(([k, v]) => [k, v.cpa])))}

def _axes():
    import matplotlib.pyplot as _plt
    nums = _plt.get_fignums()
    assert nums, "no figure: draw a chart with plt.bar or kpis['cpa'].plot.bar()"
    axes = _plt.figure(nums[-1]).axes
    assert axes, "the figure is empty"
    return axes[0]

def _bars(ax):
    import matplotlib.patches as _p
    bars = [b for b in ax.patches if isinstance(b, _p.Rectangle) and b.get_height() > 0]
    labels = [t.get_text() for t in ax.get_xticklabels()]
    return bars, labels

def test_bars_are_the_cpa():
    """One bar per channel, its height the channel's CPA, sorted from cheapest to most expensive."""
    ax = _axes()
    bars, labels = _bars(ax)
    assert len(bars) == 5, f"{len(bars)} bars"
    heights = [round(b.get_height(), 2) for b in sorted(bars, key=lambda b: b.get_x())]
    order = sorted(EXPECTED_CPA, key=EXPECTED_CPA.get)
    assert heights == [EXPECTED_CPA[c] for c in order], heights
    assert labels == order, labels

def test_axis_from_zero():
    """The value axis starts at zero (no cut axis)."""
    assert _axes().get_ylim()[0] == 0, _axes().get_ylim()

def test_title_and_unit():
    """The chart has a title and the axis says the unit (€)."""
    ax = _axes()
    assert ax.get_title().strip(), "no title"
    assert "€" in ax.get_ylabel() or "EUR" in ax.get_ylabel().upper(), ax.get_ylabel() or "no y-axis label"
`,
      wrong: [
        `import matplotlib.pyplot as plt\n${CLEAN}\n\n${KPIS}\n\n${READ}\nkept, anomalies, report = clean(df)\nkpis = channel_kpis(kept)\ncpa = kpis["cpa"].sort_values()\nplt.bar(cpa.index, cpa.values)\nplt.ylim(3, 90)\nplt.title("CPA by channel")\nplt.ylabel("CPA (€)")\n`,
        `import matplotlib.pyplot as plt\n${CLEAN}\n\n${KPIS}\n\n${READ}\nkept, anomalies, report = clean(df)\nkpis = channel_kpis(kept)\nplt.bar(kpis.index, kpis["cpa"])\nplt.title("CPA")\nplt.ylabel("CPA (€)")\n`,
      ],
      hints: [
        "kpis[\"cpa\"].sort_values() gives the channels from the cheapest; plt.bar(s.index, s.values) draws it.",
        "ax.set_ylim(bottom=0) (or plt.ylim(bottom=0)) keeps the axis from zero.",
        "ax.set_title(…) and ax.set_ylabel(\"CPA (€)\").",
      ],
      docs: [
        ["fig, ax = plt.subplots()", "A figure and its drawing area; ax.bar(x, heights) draws bars."],
        ["ax.set_ylim(bottom=0)", "The axis starts at zero. Bars compare lengths: a cut axis makes a small gap look large."],
        ["ax.set_title, ax.set_ylabel", "Say what is shown and in which unit."],
        ["plt.savefig(path)", "Saves the figure as a file (PNG, SVG, PDF)."],
      ],
      takeaway: "A bar chart compares lengths: sort it, start it at zero, name the unit.",
      skill: "python.charts-with-matplotlib.write",
    },
    {
      id: "py3.pd-read-results",
      version: 1,
      kind: "questions",
      title: "Read the results like an analyst",
      mobile: ["py-11", "py-data-1"],
      concepts: ["pandas-aggregating", "charts-with-matplotlib", "data-validation"],
      goal: "Interpret the channel table: what it shows, what it cannot show.",
      instructions: [
        `The cleaned quarter gives, by channel: Search CPA ${E.channels.Search.cpa} € and ROAS ${E.channels.Search.roas}; Social CPA ${E.channels.Social.cpa} € and ROAS ${E.channels.Social.roas}; Display CPA ${E.channels.Display.cpa} € and ROAS ${E.channels.Display.roas}; Email CPA ${E.channels.Email.cpa} € and ROAS ${E.channels.Email.roas}; Affiliates CPA ${E.channels.Affiliates.cpa} € and ROAS ${E.channels.Affiliates.roas}. ${E.problems.length} rows were excluded.`,
      ],
      questions: [
        { id: "q_mean_ratios", prompt: "A colleague averages each row's CPA to get the channel CPA. What is the problem?", options: ["None: it is the same number", "Small campaigns weigh as much as large ones, so the figure is not the channel's cost per acquisition", "The mean is always higher than the ratio of totals", "pandas cannot compute a mean by group"], answer: 1, explain: "The channel CPA is total spend ÷ total conversions. A mean of row ratios weights every row equally, whatever its size; it can be higher or lower.", skill: "python.pandas-aggregating.interpret" },
        { id: "q_display", prompt: `Display has a ROAS of ${E.channels.Display.roas}. Which statement is supported by this table alone?`, options: ["Display should be stopped now", "Display returned less tracked revenue than it cost this quarter; before cutting it, check its role (reach, assisted conversions) and the attribution model", "Display causes losses on every campaign", "Display would be profitable with twice the budget"], answer: 1, explain: "The table shows last-touch tracked revenue for one quarter. It does not show assisted conversions, brand effects or what more budget would do.", skill: "python.pandas-aggregating.interpret" },
        { id: "q_excluded", prompt: "Why report the excluded rows instead of quietly dropping them?", options: ["Because pandas requires it", "So that the reader knows which spend is not in the KPIs and can fix the source", "Because excluded rows are always errors of the analyst", "To make the table longer"], answer: 1, explain: "Excluding is a decision: the reader must see what was left out (here 5 rows) and why, and can ask for the data to be corrected.", skill: "python.data-validation.interpret" },
        { id: "q_axis", prompt: "A chart of CPA by channel starts its axis at 3 €. What is wrong?", options: ["Nothing: it zooms on the differences", "Bar lengths no longer compare the values: Email (4.29 €) looks almost empty next to Search", "Bars must always be green", "Matplotlib refuses this setting"], answer: 1, explain: "Bars are read by their length; a cut axis exaggerates gaps. Start at zero, or use dots if the values are all far from zero.", skill: "python.charts-with-matplotlib.interpret" },
      ],
      hints: ["Which rows weigh more in a total?", "What does tracked revenue leave out?", "Who reads the report, and what do they need to trust it?"],
      docs: [["What a quarter of last-touch data can say", "How each channel performed on the tracked revenue, with the rows used. Not what caused the sales, nor what more budget would do."]],
      takeaway: "A figure is a claim: say what it measures, on which rows, and what it cannot tell.",
    },
  ],
};

// ---------- Project 2: Campaign Performance Report (multi-file project) ----------
// Offered from the Projects page as a template. Its tests use small,
// hand-made data that differ from the campaign file, so a script that
// prints the expected figures without computing them fails.
const REPORT_TESTS = String.raw`"""Tests of the campaign report on small, hand-made data (not the campaign
file): a script that hard-codes the figures fails them. Run: python -m pytest"""
import pandas as pd

from report.cleaning import clean
from report.kpis import channel_kpis


def frame(rows):
    cols = ["date", "campaign", "channel", "spend", "impressions", "clicks", "conversions", "revenue"]
    return pd.DataFrame(rows, columns=cols).astype(str)


ROWS = [
    ["2026-07-06", "A", "Search", "100.00", "1000", "50", "5", "400.00"],
    ["2026-07-06", "B", "search ", "€1 000,00", "9000", "450", "45", "1600.00"],
    ["06/07/2026", "C", "Email", "10.00", "500", "20", "2", "50.00"],
    ["2026-07-13", "D", "Email", "-5.00", "100", "10", "1", "20.00"],
    ["2026-07-13", "E", "Social", "50.00", "2000", "40", "", "100.00"],
    ["2026-07-13", "F", "Social", "60.00", "2000", "40", "41", "100.00"],
    ["2026-07-13", "A", "Search", "100.00", "1000", "50", "5", "400.00"],
    ["", "TOTAL", "", "", "", "", "", ""],
]


def test_rules_are_counted():
    kept, anomalies, report = clean(frame(ROWS))
    assert report["removed"] == {"total_line": 1, "duplicates": 0}
    assert report["corrected"]["channel"] == 1 and report["corrected"]["date"] == 1 and report["corrected"]["spend"] == 1
    assert report["excluded"] == 3 and len(kept) == 4


def test_duplicates_are_removed():
    kept, _, report = clean(frame(ROWS + [ROWS[0]]))
    assert report["removed"]["duplicates"] == 1


def test_kpis_are_ratios_of_totals():
    kept, _, _ = clean(frame(ROWS))
    k = channel_kpis(kept)
    # Search: spend 100 + 1000 + 100, conversions 5 + 45 + 5 → CPA 21.82 (a mean of row CPAs would give 20.74).
    assert k.loc["Search", "cpa"] == 21.82
    assert k.loc["Search", "roas"] == round(2400 / 1200, 2)
    assert k.loc["Email", "ctr"] == 4.0
    assert "Social" not in k.index  # both Social rows were excluded


def test_no_channel_left_without_rows():
    kept, _, _ = clean(frame(ROWS))
    assert set(channel_kpis(kept).index) == set(kept["channel"])
`;

export const CAMPAIGN_REPORT_TEMPLATE = {
  id: "campaign-report",
  label: "Project 2 — Campaign Performance Report",
  entry: "main.py",
  requires: ["pandas", "matplotlib"],
  files: {
    "main.py": String.raw`"""Campaign Performance Report — Q3 2026.

Runs the whole analysis: clean the export, compute channel KPIs, draw the
charts, write the outputs. Run from the project folder: python main.py
"""
import os

import pandas as pd

from report.charts import cpa_chart
from report.cleaning import clean
from report.kpis import channel_kpis

DATA = "data/campaigns.csv"
OUT = "outputs"


def main():
    raw = pd.read_csv(DATA, dtype=str, keep_default_na=False)
    kept, anomalies, report = clean(raw)
    kpis = channel_kpis(kept)
    print("Transformation report:", report)
    print()
    print("Excluded rows:")
    print(anomalies[["date", "campaign", "channel", "problems"]].to_string(index=False))
    print()
    print("Channel performance:")
    print(kpis.to_string())
    cpa_chart(kpis)
    os.makedirs(OUT, exist_ok=True)
    kept.to_csv(f"{OUT}/campaigns_clean.csv", index=False)
    anomalies.to_csv(f"{OUT}/anomalies.csv", index=False)
    kpis.to_csv(f"{OUT}/channel_kpis.csv")
    # TODO (your synthesis): write SYNTHESIS.md from these figures.


if __name__ == "__main__":
    main()
`,
    "report/__init__.py": "",
    "report/cleaning.py": CLEAN.replace("import pandas as pd\n", `"""Cleaning rules: remove, correct, exclude — each counted in the report."""\nimport pandas as pd\n`),
    "report/kpis.py": `"""Channel KPIs from the totals."""\n\n\ndef channel_kpis(df):\n    """TODO: group by channel, add up spend, impressions, clicks, conversions and\n    revenue, then compute ctr, conversion_rate (in %), cpa and roas from the\n    totals; round to 2 decimals at the end."""\n    raise NotImplementedError\n`,
    "report/charts.py": String.raw`"""Charts: honest bar charts (sorted, from zero, titled, with units)."""
import matplotlib

matplotlib.use("Agg")
import matplotlib.pyplot as plt


def cpa_chart(kpis, path="outputs/cpa_by_channel.png"):
    """TODO: bar chart of CPA by channel, sorted, axis from zero, title and unit.
    Save it to path (create the folder first) and return the figure."""
    raise NotImplementedError
`,
    "tests/test_report.py": REPORT_TESTS,
    "data/campaigns.csv": CAMPAIGNS_CSV,
    "requirements.txt": "pandas>=2.2\nmatplotlib>=3.8\npytest>=8\n",
    "SYNTHESIS.md": "# Campaign Performance Report — Q3 2026\n\n## Data and cleaning\n\n(What was removed, corrected and excluded, and why.)\n\n## Channel performance\n\n(The table, and the two or three figures that matter.)\n\n## Recommendations\n\n(One action per channel, with its main figure and what you would check before acting.)\n\n## Limits\n\n(What these data cannot show.)\n",
    "README.md": "# Campaign Performance Report\n\nA Skilltrail project (Python Workspace, Module 3).\n\n## Run it on your computer\n\n```\npython -m venv .venv\nsource .venv/bin/activate      # Windows: .venv\\Scripts\\activate\npip install -r requirements.txt\npython main.py                 # writes outputs/\npython -m pytest               # runs tests/\n```\n\nPython 3.10 or later. In the browser workspace, the outputs/ files are\nwritten inside the runner only (not saved): run the export locally to get them.\n\n## Deliverables\n\n- `main.py` and `report/` — the script\n- `outputs/campaigns_clean.csv` — the cleaned data\n- `outputs/anomalies.csv` — the excluded rows and why\n- `outputs/channel_kpis.csv` — the channel performance table\n- `outputs/cpa_by_channel.png` — the chart\n- `SYNTHESIS.md` — your findings and recommendations\n",
  },
  grid: [
    "The cleaning rules are written, and the report says how many rows each removed, corrected or excluded.",
    "The excluded rows are listed with their reason, and the spend they represent is stated.",
    "Every ratio comes from totals (CPA = spend ÷ conversions per channel), and matches the reference figures.",
    "The chart is sorted, starts at zero, has a title and a unit.",
    "Each recommendation names the channel, the action and the figure it rests on.",
    "The synthesis says what the data cannot show (attribution, one quarter, tracked revenue only).",
    "The tests pass on data other than the campaign file, and the project runs on another computer from the README.",
  ],
  // A professional model answer, shown on request after the self-assessment.
  // Never used to score the learner's own recommendations.
  model: [
    `Data and cleaning. The export has ${E.rows_in_file} lines. Removed: 1 TOTAL line and ${E.dropped.duplicates} exact duplicate. Corrected: 2 channel spellings, 1 date in DD/MM/YYYY, 1 amount written “€1 204,50”. Excluded and listed: ${E.problems.length} rows (missing spend, conversions or revenue, a negative spend, conversions above clicks). The KPIs use ${E.rows_used} rows.`,
    `Performance. Search carries most of the spend (${E.channels.Search.spend.toLocaleString("en")} €) at a CPA of ${E.channels.Search.cpa} € and a ROAS of ${E.channels.Search.roas}. Email is the most efficient (CPA ${E.channels.Email.cpa} €, ROAS ${E.channels.Email.roas}) but small. Affiliates return ${E.channels.Affiliates.roas} € per euro. Social (ROAS ${E.channels.Social.roas}) and above all Display (ROAS ${E.channels.Display.roas}, CPA ${E.channels.Display.cpa} €) are the weakest on tracked revenue.`,
    "Recommendations. Email: grow the list and the send frequency before the budget (its scale is limited by the audience, not by money). Affiliates: keep, and check commission terms and fraud controls before scaling. Search: keep; look for campaigns with a CPA above the channel figure. Social: test new creatives and audiences for a month with a clear target before deciding. Display: do not cut on this table alone — check its assisted conversions and reach goals; if it has no such role, reduce it and move the budget to a measured test.",
    "Limits. One quarter of last-touch tracked revenue: it shows how each channel performed, not what caused the sales, nor what more budget would bring. The excluded rows should be corrected at the source and the analysis rerun.",
  ],
};

export const PANDAS_SCRATCH = { REFERENCE, CLEAN, KPIS };
