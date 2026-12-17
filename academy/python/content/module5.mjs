// Module 5 — Dates, Time Series & Automation (Forge tranche 5).
//
// From parsing a date to a weekly report that runs by itself on the
// learner's computer. Data: datasets/timeseries/*.csv (generated with
// documented seeds); expected figures from datasets/timeseries_reference.py
// (standard library only), independent of the pandas code learners write.
// Three distinctions run through the module: calendar vs rolling vs
// incomplete periods; a missing day vs a zero; a forecast that sees only the
// past vs one that leaks the future.

import { TS_EXPECTED as T } from "../datasets/timeseries-expected.mjs";

const PY = (x) => JSON.stringify(x).replace(/null/g, "None").replace(/true/g, "True").replace(/false/g, "False");
const FR = { "daily-fr.csv": "datasets/timeseries/daily-fr.csv" };
const BOTH = { ...FR, "daily-de.csv": "datasets/timeseries/daily-de.csv" };
const WEEKS = Object.fromEntries(Object.entries(T.fr.weeks).map(([k, w]) => [k, { days: w.days, sessions: w.sessions, orders: w.orders, revenue: w.revenue, complete: w.complete }]));

const READ_FR = `df = pd.read_csv("/data/daily-fr.csv", parse_dates=["date"])`;

export const MODULE5 = {
  id: "time-series",
  title: "Dates, time series and automation",
  summary: "Parse and validate dates, build weekly and monthly views without lying about missing days, forecast honestly, and write a script that can run every Monday on your computer.",
  recap: "On mobile: Regex, dates and files; Files; Files, modules and network errors; The developer’s workshop. Here: real daily exports, time zones, resampling, rolling windows, naive forecasts with a chronological split, logging — and Project 4, a weekly report you can schedule locally.",
  requires: ["pandas", "tzdata"],
  exercises: [
    {
      id: "py5.parse-dates",
      version: 1,
      kind: "function",
      title: "Parse dates, refuse the doubtful ones",
      mobile: ["py-regex-1", "py-err-4"],
      concepts: ["dates-and-times", "data-validation"],
      goal: "Read the three date formats your exports use — and raise a clear error for everything else, including impossible dates.",
      instructions: [
        "Write parse_date(text) returning a datetime.date. Accepted, after stripping spaces: 2026-03-29 (ISO), 29/03/2026 and 29.03.2026 (day first, four-digit year).",
        "Anything else raises ValueError with a message that quotes the text: impossible dates (2026-02-30), two-digit years (29/03/26: which century?), other orders (2026/03/29), empty text.",
        "datetime.strptime does the checking for you; try the formats one after the other.",
      ],
      starter: `from datetime import date, datetime


def parse_date(text):
    ...


print(parse_date("29/03/2026"), parse_date(" 2026-10-25 "), parse_date("25.10.2026"))
`,
      solution: `from datetime import date, datetime

FORMATS = ["%Y-%m-%d", "%d/%m/%Y", "%d.%m.%Y"]


def parse_date(text):
    t = (text or "").strip()
    for fmt in FORMATS:
        try:
            d = datetime.strptime(t, fmt).date()
        except ValueError:
            continue
        if fmt != "%Y-%m-%d" and len(t.replace("/", ".").split(".")[-1]) != 4:
            break
        return d
    raise ValueError(f"not a date in an accepted format: {text!r}")


print(parse_date("29/03/2026"), parse_date(" 2026-10-25 "), parse_date("25.10.2026"))
`,
      tests: `import random as _random
from datetime import date as _date, timedelta as _td

def test_accepted_formats():
    """ISO, DD/MM/YYYY and DD.MM.YYYY are read, spaces ignored."""
    assert parse_date("2026-03-29") == _date(2026, 3, 29)
    assert parse_date(" 29/03/2026 ") == _date(2026, 3, 29)
    assert parse_date("01.12.2025") == _date(2025, 12, 1)

def test_refused():
    """Impossible dates, two-digit years, other orders and empty text raise ValueError quoting the text."""
    for bad in ["2026-02-30", "31/04/2026", "29/03/26", "2026/03/29", "", "n/a", "03-29-2026"]:
        try:
            parse_date(bad)
        except ValueError as e:
            assert repr(bad) in str(e), f"the message should quote {bad!r}: {e}"
        else:
            raise AssertionError(f"{bad!r} was accepted")

def test_random_dates():
    """Random dates in the three formats (different at every test run)."""
    rnd = _random.Random(SEED)
    for _ in range(50):
        d = _date(2020, 1, 1) + _td(days=rnd.randrange(3000))
        fmt = rnd.choice(["%Y-%m-%d", "%d/%m/%Y", "%d.%m.%Y"])
        assert parse_date(d.strftime(fmt)) == d, d.strftime(fmt)
`,
      wrong: [
        `from datetime import datetime\n\ndef parse_date(text):\n    t = text.strip().replace("/", "-").replace(".", "-")\n    parts = t.split("-")\n    if len(parts[0]) == 4:\n        y, m, d = parts\n    else:\n        d, m, y = parts\n    return datetime(int(y), int(m), int(d)).date()\n`,
        `from datetime import datetime\n\ndef parse_date(text):\n    for fmt in ["%Y-%m-%d", "%d/%m/%Y", "%d.%m.%Y", "%d/%m/%y"]:\n        try:\n            return datetime.strptime(text.strip(), fmt).date()\n        except ValueError:\n            pass\n    raise ValueError(f"not a date: {text!r}")\n`,
      ],
      hints: ["datetime.strptime(text, \"%d/%m/%Y\") raises ValueError when the text does not match — or when the date does not exist.", "Loop over the formats; return at the first that works; raise after the loop.", "%Y accepts years written with fewer digits on some systems: check that the year has four characters."],
      docs: [["datetime.strptime(text, format)", "Parses text with a format: %Y four-digit year, %m month, %d day. Invalid dates (30 February) raise ValueError."], ["Refuse, don't guess", "03/04/2026 is 3 April in Europe and March 4 in the US: decide the convention per export and refuse what does not fit."]],
      takeaway: "A date parser is a validator: what it refuses protects every figure computed after it.",
      skill: "python.dates-and-times.write",
      objectives: { test_refused: "python.data-validation.write" },
    },
    {
      id: "py5.periods",
      version: 2,
      kind: "function",
      title: "Calendar, rolling and incomplete periods",
      mobile: ["py-regex-1"],
      concepts: ["dates-and-times"],
      goal: "Compute the periods a weekly report compares — and never compare an incomplete week with a complete one.",
      instructions: [
        "Write report_periods(today) for a report produced on the date today (a datetime.date). Return a dictionary of (start, end) pairs, both included (see the 1st-of-month rule for month_to_date):",
        "\"week\": the last complete ISO week (Monday–Sunday) ending before today; \"previous_week\": the week before it; \"month_to_date\": from the 1st of today's month to yesterday, or None when today is the 1st of the month because no day of the current month is complete yet (incomplete by nature: compare it only with the same days of another month); \"rolling_28\": the 28 days ending yesterday (a rolling window, not a calendar period).",
        "A report run on a Wednesday must not use the current week: it has only two days.",
        "On the 1st of any month, month_to_date is None; never return an interval whose end is before its start.",
      ],
      starter: `from datetime import date, timedelta


def report_periods(today):
    ...


print(report_periods(date(2026, 11, 30)))
`,
      solution: `from datetime import date, timedelta


def report_periods(today):
    yesterday = today - timedelta(days=1)
    this_monday = today - timedelta(days=today.weekday())
    week_start = this_monday - timedelta(days=7)
    return {
        "week": (week_start, week_start + timedelta(days=6)),
        "previous_week": (week_start - timedelta(days=7), week_start - timedelta(days=1)),
        "month_to_date": None if today.day == 1 else (today.replace(day=1), yesterday),
        "rolling_28": (yesterday - timedelta(days=27), yesterday),
    }


print(report_periods(date(2026, 11, 30)))
`,
      tests: `import random as _random
from datetime import date as _date, timedelta as _td

def test_monday_report():
    """Run on Monday 30 November 2026: week 23–29 November, previous 16–22, rolling 2–29 November."""
    p = report_periods(_date(2026, 11, 30))
    assert p["week"] == (_date(2026, 11, 23), _date(2026, 11, 29)), p["week"]
    assert p["previous_week"] == (_date(2026, 11, 16), _date(2026, 11, 22))
    assert p["rolling_28"] == (_date(2026, 11, 2), _date(2026, 11, 29))
    assert p["month_to_date"] == (_date(2026, 11, 1), _date(2026, 11, 29))

def test_midweek_uses_last_complete_week():
    """Run on a Wednesday: the current, incomplete week is not used."""
    p = report_periods(_date(2026, 12, 2))
    assert p["week"] == (_date(2026, 11, 23), _date(2026, 11, 29)), p["week"]
    assert p["previous_week"] == (_date(2026, 11, 16), _date(2026, 11, 22))
    assert p["rolling_28"] == (_date(2026, 11, 4), _date(2026, 12, 1))
    assert p["month_to_date"] == (_date(2026, 12, 1), _date(2026, 12, 1))

def test_first_day_has_no_month_to_date():
    """On the 1st, no day of the current month is complete yet: month_to_date is None."""
    for today, week, previous, rolling in [
        (_date(2026, 12, 1), (_date(2026, 11, 23), _date(2026, 11, 29)), (_date(2026, 11, 16), _date(2026, 11, 22)), (_date(2026, 11, 3), _date(2026, 11, 30))),
        (_date(2027, 1, 1), (_date(2026, 12, 21), _date(2026, 12, 27)), (_date(2026, 12, 14), _date(2026, 12, 20)), (_date(2026, 12, 4), _date(2026, 12, 31))),
    ]:
        p = report_periods(today)
        assert p["month_to_date"] is None, (today, p["month_to_date"])
        assert p["week"] == week, (today, p["week"])
        assert p["previous_week"] == previous, (today, p["previous_week"])
        assert p["rolling_28"] == rolling, (today, p["rolling_28"])

def test_leap_year_first_march():
    """On 1 March of a leap year, yesterday is 29 February; month_to_date is None and the other windows use the leap day."""
    p = report_periods(_date(2028, 3, 1))
    assert p["month_to_date"] is None
    assert p["week"] == (_date(2028, 2, 21), _date(2028, 2, 27)), p["week"]
    assert p["previous_week"] == (_date(2028, 2, 14), _date(2028, 2, 20))
    assert p["rolling_28"] == (_date(2028, 2, 2), _date(2028, 2, 29))

def test_month_boundaries_and_year_change():
    """On the 2nd, month_to_date has one day; on the last day it ends yesterday; in January it starts on the new year."""
    second = report_periods(_date(2026, 12, 2))
    assert second["month_to_date"] == (_date(2026, 12, 1), _date(2026, 12, 1))
    last = report_periods(_date(2026, 12, 31))
    assert last["month_to_date"] == (_date(2026, 12, 1), _date(2026, 12, 30))
    assert last["rolling_28"] == (_date(2026, 12, 3), _date(2026, 12, 30))
    new_year = report_periods(_date(2027, 1, 2))
    assert new_year["month_to_date"] == (_date(2027, 1, 1), _date(2027, 1, 1))
    assert new_year["week"] == (_date(2026, 12, 21), _date(2026, 12, 27))
    assert new_year["previous_week"] == (_date(2026, 12, 14), _date(2026, 12, 20))
    assert new_year["rolling_28"] == (_date(2026, 12, 5), _date(2027, 1, 1))

def test_any_day():
    """Any report date (different at every test run): periods follow the contract, including the 1st."""
    rnd = _random.Random(SEED)
    for _ in range(40):
        today = _date(2025, 1, 1) + _td(days=rnd.randrange(800))
        p = report_periods(today)
        (a, b), (c, d) = p["week"], p["previous_week"]
        assert a.weekday() == 0 and b.weekday() == 6 and (b - a).days == 6 and b < today and (today - b).days <= 7, (today, p["week"])
        assert d == a - _td(days=1) and c == a - _td(days=7)
        yesterday = today - _td(days=1)
        assert p["rolling_28"][1] == yesterday and (p["rolling_28"][1] - p["rolling_28"][0]).days == 27
        mtd = p["month_to_date"]
        if today.day == 1:
            assert mtd is None, (today, mtd)
        else:
            assert mtd == (today.replace(day=1), yesterday), (today, mtd)
            assert mtd[0] <= mtd[1]
`,
      wrong: [
        `from datetime import timedelta\n\ndef report_periods(today):\n    y = today - timedelta(days=1)\n    return {"week": (today - timedelta(days=7), y), "previous_week": (today - timedelta(days=14), today - timedelta(days=8)), "month_to_date": (today.replace(day=1), y), "rolling_28": (y - timedelta(days=27), y)}\n`,
        `from datetime import timedelta\n\ndef report_periods(today):\n    m = today - timedelta(days=today.weekday())\n    y = today - timedelta(days=1)\n    return {"week": (m, m + timedelta(days=6)), "previous_week": (m - timedelta(days=7), m - timedelta(days=1)), "month_to_date": (today.replace(day=1), y), "rolling_28": (y - timedelta(days=27), y)}\n`,
        `from datetime import timedelta\n\ndef report_periods(today):\n    y = today - timedelta(days=1)\n    m = today - timedelta(days=today.weekday())\n    s = m - timedelta(days=7)\n    return {"week": (s, s + timedelta(days=6)), "previous_week": (s - timedelta(days=7), s - timedelta(days=1)), "month_to_date": (today.replace(day=1), y), "rolling_28": (y - timedelta(days=27), y)}\n`,
      ],
      hints: ["today.weekday() is 0 on Monday … 6 on Sunday; today − weekday days is this week's Monday.", "The last complete week starts 7 days before this week's Monday.", "A rolling window ends yesterday and starts 27 days earlier (28 days, both included). On the 1st of a month no day of that month is complete yet: month_to_date is None."],
      docs: [["Calendar period", "A fixed slice of the calendar (an ISO week, a month). Comparable when complete."], ["Rolling window", "The last N days, whatever the calendar: smooth, but each day it drops one day and adds another."], ["Incomplete period", "The current week or month: fine to monitor, wrong to compare with a complete one. On the 1st, no day of the new month has finished: month_to_date is None."]],
      takeaway: "Before any comparison: which periods, are they complete, and are they the same length?",
      skill: "python.dates-and-times.write",
    },
    {
      id: "py5.paris-days",
      version: 1,
      kind: "function",
      requires: ["pandas", "tzdata"],
      timeoutMs: 40000,
      title: "UTC timestamps, Paris days",
      mobile: ["py-regex-1"],
      concepts: ["dates-and-times", "time-series-in-pandas"],
      goal: "Turn payment timestamps recorded in UTC into totals per Paris day — including the 23-hour and 25-hour days.",
      instructions: [
        "/data/payments-utc.csv has paid_at (ISO 8601 in UTC, ending in Z) and amount. The finance team reports by Paris day.",
        "Write paris_days(path) returning a DataFrame indexed by local date (a string YYYY-MM-DD) with columns count and amount (rounded to 2 decimals): read with pandas, pd.to_datetime(..., utc=True), .dt.tz_convert(\"Europe/Paris\"), then group by the local date.",
        "Compare with grouping by UTC date: payments made in Paris after midnight but before 01:00 (02:00 in summer) change day. And 29 March 2026 has only 23 hours in Paris.",
      ],
      starter: `import pandas as pd


def paris_days(path):
    ...


print(paris_days("/data/payments-utc.csv"))
`,
      solution: `import pandas as pd


def paris_days(path):
    df = pd.read_csv(path)
    local = pd.to_datetime(df["paid_at"], utc=True).dt.tz_convert("Europe/Paris")
    df["day"] = local.dt.strftime("%Y-%m-%d")
    out = df.groupby("day")["amount"].agg(count="size", amount="sum")
    out["amount"] = out["amount"].round(2)
    return out


print(paris_days("/data/payments-utc.csv"))
`,
      dataFiles: { "payments-utc.csv": "datasets/timeseries/payments-utc.csv" },
      tests: `EXPECTED = ${PY(T.payments.paris_days)}
UTC = ${PY(T.payments.utc_days)}

def _table():
    t = paris_days("/data/payments-utc.csv")
    return {str(k): {"count": int(r["count"]), "amount": round(float(r["amount"]), 2)} for k, r in t.iterrows()}

def test_paris_days():
    """Totals per Paris day match the reference (computed with zoneinfo)."""
    got = _table()
    assert got == EXPECTED, {k: (got.get(k), EXPECTED.get(k)) for k in set(got) | set(EXPECTED) if got.get(k) != EXPECTED.get(k)}

def test_not_utc_days():
    """The result is not the UTC grouping (late-evening payments move to the next Paris day)."""
    assert _table() != UTC, "these are UTC days: convert to Europe/Paris first"

def test_other_payments():
    """A random half of the payments (different at every test run), checked with zoneinfo."""
    import csv, random as _r
    from datetime import datetime, timezone
    from zoneinfo import ZoneInfo
    rows = list(csv.DictReader(open("/data/payments-utc.csv")))
    keep = _r.Random(SEED).sample(rows, len(rows) // 2)
    with open("/data/sample.csv", "w", newline="") as f:
        w = csv.DictWriter(f, fieldnames=["paid_at", "amount"]); w.writeheader(); w.writerows(keep)
    exp = {}
    for r in keep:
        d = datetime.strptime(r["paid_at"], "%Y-%m-%dT%H:%M:%SZ").replace(tzinfo=timezone.utc).astimezone(ZoneInfo("Europe/Paris")).date().isoformat()
        e = exp.setdefault(d, [0, 0.0]); e[0] += 1; e[1] += float(r["amount"])
    t = paris_days("/data/sample.csv")
    got = {str(k): (int(r["count"]), round(float(r["amount"]), 2)) for k, r in t.iterrows()}
    assert got == {k: (v[0], round(v[1], 2)) for k, v in exp.items()}

def test_dst_day():
    """29 March 2026 is a 23-hour day in Paris: its payments are counted, none lost or doubled."""
    got = _table()
    assert sum(v["count"] for v in got.values()) == ${T.payments.n}
    assert "2026-03-29" in got and "2026-10-25" in got
`,
      wrong: [
        `import pandas as pd\n\ndef paris_days(path):\n    df = pd.read_csv(path)\n    df["day"] = df["paid_at"].str[:10]\n    out = df.groupby("day")["amount"].agg(count="size", amount="sum")\n    out["amount"] = out["amount"].round(2)\n    return out\n`,
        `import pandas as pd\n\ndef paris_days(path):\n    df = pd.read_csv(path)\n    local = pd.to_datetime(df["paid_at"], utc=True) + pd.Timedelta(hours=1)\n    df["day"] = local.dt.strftime("%Y-%m-%d")\n    out = df.groupby("day")["amount"].agg(count="size", amount="sum")\n    out["amount"] = out["amount"].round(2)\n    return out\n`,
      ],
      hints: ["pd.to_datetime(df[\"paid_at\"], utc=True) reads the Z as UTC.", ".dt.tz_convert(\"Europe/Paris\") changes the clock, not the moment.", "Adding one hour is wrong half of the year: Paris is UTC+1 in winter and UTC+2 in summer."],
      docs: [["UTC and local time", "A timestamp in UTC names one moment; the local date depends on the time zone and its daylight-saving rules."], ["Daylight saving in Paris", "Clocks go forward on the last Sunday of March (a 23-hour day) and back on the last Sunday of October (25 hours)."], ["tzdata", "Pyodide has no system time-zone database: the workspace loads the tzdata package with pandas or zoneinfo."]],
      takeaway: "Store moments in UTC; convert to the reporting time zone at the last step, with real time-zone rules.",
      skill: "python.dates-and-times.write",
      objectives: { test_paris_days: "python.time-series-in-pandas.write" },
    },
    {
      id: "py5.weekly",
      version: 1,
      kind: "function",
      requires: ["pandas"],
      timeoutMs: 40000,
      title: "Weekly totals that admit missing days",
      mobile: ["py-11"],
      concepts: ["time-series-in-pandas", "pandas-aggregating"],
      goal: "Resample daily data into ISO weeks, count the days each week really has, and flag incomplete weeks.",
      instructions: [
        "/data/daily-fr.csv: one row per day (date, sessions, orders, revenue, spend). Three days of March 2026 are MISSING (a tracking outage): there are no rows for them.",
        "Write weekly(df) returning a DataFrame indexed by each week's Monday with columns days (days with data), sessions, orders, revenue (sums) and complete (True when the week has its 7 days). Use df.set_index(\"date\").resample(\"W-MON\", label=\"left\", closed=\"left\") — weeks starting on Monday.",
        "A week with 4 days of data has lower sums for that reason alone: never compare it as if it were complete.",
      ],
      starter: `import pandas as pd


def weekly(df):
    ...


${READ_FR}
w = weekly(df)
print(w[~w["complete"]])
print(w.tail())
`,
      solution: `import pandas as pd


def weekly(df):
    r = df.set_index("date").resample("W-MON", label="left", closed="left")
    out = r[["sessions", "orders", "revenue"]].sum()
    out["days"] = r["sessions"].count()
    out["revenue"] = out["revenue"].round(2)
    out["complete"] = out["days"] == 7
    return out[["days", "sessions", "orders", "revenue", "complete"]]


${READ_FR}
w = weekly(df)
print(w[~w["complete"]])
print(w.tail())
`,
      dataFiles: FR,
      tests: `import random as _random
EXPECTED = ${PY(WEEKS)}

def _read(path="/data/daily-fr.csv"):
    import pandas as _pd
    return _pd.read_csv(path, parse_dates=["date"])

def _as_dict(w):
    return {k.strftime("%Y-%m-%d"): {"days": int(r["days"]), "sessions": int(r["sessions"]), "orders": int(r["orders"]), "revenue": round(float(r["revenue"]), 2), "complete": bool(r["complete"])} for k, r in w.iterrows()}

def test_weeks():
    """Every ISO week: days, sums and completeness match the reference."""
    got = _as_dict(weekly(_read()))
    bad = [k for k in EXPECTED if got.get(k) != EXPECTED[k]]
    assert not bad and len(got) == len(EXPECTED), f"{len(bad)} weeks differ, first: {bad[:1] and (bad[0], got.get(bad[0]), EXPECTED[bad[0]])}"

def test_outage_week():
    """The week of 9 March 2026 has 4 days of data and is flagged incomplete."""
    w = _as_dict(weekly(_read()))
    assert w["2026-03-09"]["days"] == 4 and w["2026-03-09"]["complete"] is False, w["2026-03-09"]

def test_other_gaps():
    """Other days removed at random (different at every test run): days and flags follow."""
    import csv
    rnd = _random.Random(SEED)
    rows = list(csv.DictReader(open("/data/daily-fr.csv")))
    keep = [r for r in rows if rnd.random() > 0.03]
    with open("/data/gaps.csv", "w", newline="") as f:
        wr = csv.DictWriter(f, fieldnames=list(rows[0])); wr.writeheader(); wr.writerows(keep)
    from datetime import date, timedelta
    exp = {}
    for r in keep:
        d = date.fromisoformat(r["date"]); m = (d - timedelta(days=d.weekday())).isoformat()
        e = exp.setdefault(m, [0, 0]); e[0] += 1; e[1] += int(r["orders"])
    got = _as_dict(weekly(_read("/data/gaps.csv")))
    for m, (days, orders) in exp.items():
        assert got[m]["days"] == days and got[m]["orders"] == orders and got[m]["complete"] == (days == 7), (m, got[m], days, orders)
`,
      wrong: [
        `import pandas as pd\n\ndef weekly(df):\n    r = df.set_index("date").resample("W")\n    out = r[["sessions", "orders", "revenue"]].sum()\n    out["days"] = r["sessions"].count()\n    out["revenue"] = out["revenue"].round(2)\n    out["complete"] = out["days"] == 7\n    return out[["days", "sessions", "orders", "revenue", "complete"]]\n`,
        `import pandas as pd\n\ndef weekly(df):\n    r = df.set_index("date").resample("W-MON", label="left", closed="left")\n    out = r[["sessions", "orders", "revenue"]].sum()\n    out["days"] = 7\n    out["revenue"] = out["revenue"].round(2)\n    out["complete"] = True\n    return out[["days", "sessions", "orders", "revenue", "complete"]]\n`,
      ],
      hints: ["resample(\"W\") labels weeks by their Sunday; \"W-MON\" with label=\"left\", closed=\"left\" gives weeks starting on Monday, labelled by that Monday.", "r[\"sessions\"].count() counts the days that have a row in each week.", "complete = days == 7."],
      docs: [["DataFrame.resample(rule)", "Groups a time-indexed table into regular periods: \"D\" days, \"W-MON\" weeks, \"MS\" months starting on the 1st."], ["Missing vs zero", "No row means no data. A sum over a week with missing days is smaller for that reason only; count the days."]],
      takeaway: "Count the days before you compare the weeks.",
      skill: "python.time-series-in-pandas.write",
    },
    {
      id: "py5.rolling-wow",
      version: 1,
      kind: "function",
      requires: ["pandas"],
      timeoutMs: 40000,
      title: "Rolling averages and week-over-week",
      mobile: ["py-11"],
      concepts: ["time-series-in-pandas"],
      goal: "A 7-day rolling mean that stays undefined across gaps, and week-over-week changes computed from totals of complete weeks.",
      instructions: [
        "Write rolling7(df): put the data on the full calendar (df.set_index(\"date\")[\"sessions\"].asfreq(\"D\") — missing days become NaN), then a trailing 7-day mean (.rolling(7).mean()): a window that contains a missing day stays NaN rather than averaging 6 days as if they were 7.",
        "Write wow(df): compare the last COMPLETE ISO week with the complete week before it. Return relative changes for sessions, orders and revenue, and the change of conversion rate (orders ÷ sessions, from the weekly totals) in points as a fraction.",
      ],
      starter: `import pandas as pd


def rolling7(df):
    ...


def wow(df):
    ...


${READ_FR}
print(rolling7(df).tail(3))
print(wow(df))
`,
      solution: `import pandas as pd


def rolling7(df):
    s = df.set_index("date")["sessions"].asfreq("D")
    return s.rolling(7).mean()


def wow(df):
    r = df.set_index("date").resample("W-MON", label="left", closed="left")
    w = r[["sessions", "orders", "revenue"]].sum()
    w = w[r["sessions"].count() == 7]
    a, b = w.iloc[-2], w.iloc[-1]
    return {
        "week": w.index[-1].strftime("%Y-%m-%d"),
        "sessions": b["sessions"] / a["sessions"] - 1,
        "orders": b["orders"] / a["orders"] - 1,
        "revenue": b["revenue"] / a["revenue"] - 1,
        "conversion_rate": b["orders"] / b["sessions"] - a["orders"] / a["sessions"],
    }


${READ_FR}
print(rolling7(df).tail(3))
print(wow(df))
`,
      dataFiles: BOTH,
      tests: `import math as _m
R = ${PY(T.fr.rolling7_sample)}
UNDEFINED = ${T.fr.rolling7_undefined_days}
WOW = ${PY(Object.fromEntries(["week", "sessions", "orders", "revenue", "conversion_rate"].map((k) => [k, T.fr.wow[k]])))}
WOW_DE = ${PY(Object.fromEntries(["week", "sessions", "orders", "revenue", "conversion_rate"].map((k) => [k, T.de.wow[k]])))}

def _read():
    import pandas as _pd
    return _pd.read_csv("/data/daily-fr.csv", parse_dates=["date"])

def test_rolling_respects_gaps():
    """The 7-day mean is undefined on the ${T.fr.rolling7_undefined_days} days whose window is short or crosses the outage; elsewhere it matches the reference."""
    s = rolling7(_read())
    assert int(s.isna().sum()) == UNDEFINED, f"{int(s.isna().sum())} undefined days, expected {UNDEFINED}"
    for day, v in R.items():
        got = s.loc[day]
        assert (v is None and _m.isnan(got)) or (v is not None and abs(got - v) < 1e-9), (day, got, v)

def test_wow():
    """Last complete week vs the one before: changes match the reference (ratios from totals)."""
    got = wow(_read())
    assert str(got["week"])[:10] == WOW["week"], got["week"]
    for k in ("sessions", "orders", "revenue", "conversion_rate"):
        assert abs(float(got[k]) - WOW[k]) < 1e-12, (k, got[k], WOW[k])

def test_other_end_date():
    """The export cut at another day (different at every test run): the last COMPLETE week is still used."""
    import csv, random as _r
    import pandas as _pd
    from datetime import date, timedelta
    rows = list(csv.DictReader(open("/data/daily-fr.csv")))
    cut = _r.Random(SEED).randrange(200, len(rows) - 1)
    rows = rows[:cut]
    df = _pd.DataFrame(rows).astype({"sessions": int, "orders": int, "revenue": float, "spend": float})
    df["date"] = _pd.to_datetime(df["date"])
    weeks = {}
    for r in rows:
        d = date.fromisoformat(r["date"]); m = d - timedelta(days=d.weekday())
        w = weeks.setdefault(m, [0, 0, 0, 0.0]); w[0] += 1; w[1] += int(r["sessions"]); w[2] += int(r["orders"]); w[3] += float(r["revenue"])
    full = [m for m in sorted(weeks) if weeks[m][0] == 7]
    a, b = weeks[full[-2]], weeks[full[-1]]
    got = wow(df)
    assert str(got["week"])[:10] == full[-1].isoformat(), (got["week"], full[-1])
    assert abs(float(got["orders"]) - (b[2] / a[2] - 1)) < 1e-12 and abs(float(got["conversion_rate"]) - (b[2] / b[1] - a[2] / a[1])) < 1e-12

def test_other_export():
    """The German shop's export (semicolons, decimal commas, DD.MM.YYYY, a duplicated day): same function after loading it properly."""
    import pandas as _pd
    de = _pd.read_csv("/data/daily-de.csv", sep=";", decimal=",")
    de["date"] = _pd.to_datetime(de["date"], format="%d.%m.%Y")
    de = de.drop_duplicates()
    got = wow(de)
    assert str(got["week"])[:10] == WOW_DE["week"], got["week"]
    for k in ("sessions", "orders", "revenue", "conversion_rate"):
        assert abs(float(got[k]) - WOW_DE[k]) < 1e-12, (k, got[k], WOW_DE[k])
`,
      wrong: [
        `import pandas as pd\n\ndef rolling7(df):\n    return df.set_index("date")["sessions"].rolling(7, min_periods=1).mean()\n\ndef wow(df):\n    w = df.set_index("date").resample("W-MON", label="left", closed="left")[["sessions", "orders", "revenue"]].sum()\n    a, b = w.iloc[-2], w.iloc[-1]\n    return {"week": w.index[-1].strftime("%Y-%m-%d"), "sessions": b["sessions"] / a["sessions"] - 1, "orders": b["orders"] / a["orders"] - 1, "revenue": b["revenue"] / a["revenue"] - 1, "conversion_rate": b["orders"] / b["sessions"] - a["orders"] / a["sessions"]}\n`,
        `import pandas as pd\n\ndef rolling7(df):\n    return df.set_index("date")["sessions"].asfreq("D").rolling(7).mean()\n\ndef wow(df):\n    d = df.set_index("date")\n    d["cr"] = d["orders"] / d["sessions"]\n    r = d.resample("W-MON", label="left", closed="left")\n    w = r[["sessions", "orders", "revenue"]].sum(); w["cr"] = r["cr"].mean()\n    w = w[r["sessions"].count() == 7]\n    a, b = w.iloc[-2], w.iloc[-1]\n    return {"week": w.index[-1].strftime("%Y-%m-%d"), "sessions": b["sessions"] / a["sessions"] - 1, "orders": b["orders"] / a["orders"] - 1, "revenue": b["revenue"] / a["revenue"] - 1, "conversion_rate": b["cr"] - a["cr"]}\n`,
      ],
      hints: [".asfreq(\"D\") inserts the missing calendar days as NaN; rolling(7) then needs 7 real values (min_periods defaults to the window).", "Keep only complete weeks before taking the last two: a week's days = r[\"sessions\"].count().", "Conversion rate of a week = weekly orders ÷ weekly sessions, not the mean of daily rates."],
      docs: [["Series.rolling(n).mean()", "Trailing mean of the last n rows. On a calendar index (asfreq(\"D\")), rows are days; without it, rows skip the missing days."], ["Week-over-week", "Compare complete weeks of the same length; for seasonal businesses also look at the same week last year."]],
      takeaway: "Smoothing and comparing are honest only on complete, equal periods.",
      skill: "python.time-series-in-pandas.write",
      objectives: { test_other_export: "python.data-validation.write" },
    },
    {
      id: "py5.missing-zero",
      version: 1,
      kind: "debug",
      requires: ["pandas"],
      timeoutMs: 40000,
      title: "Repair: a missing day is not a zero",
      mobile: ["py-11", "py-err-2"],
      concepts: ["time-series-in-pandas", "data-validation"],
      goal: "A dashboard script turned the outage into a fake collapse. Fix it without hiding the real zero of Christmas Day.",
      instructions: [
        "The script below fills missing days with 0 before computing the average daily orders of each week, so the week of 9 March 2026 looks like a 40% drop.",
        "Fix daily_average(df): weekly mean of orders over the days that HAVE data, and a coverage column (days with data ÷ 7). Keep 25 December 2025 — the shop was closed: zero orders is a true value.",
      ],
      starter: `import pandas as pd


def daily_average(df):
    s = df.set_index("date")["orders"].asfreq("D").fillna(0)
    weeks = s.resample("W-MON", label="left", closed="left")
    return pd.DataFrame({"avg_orders": weeks.mean(), "coverage": 1.0})


${READ_FR}
print(daily_average(df).loc["2026-03-02":"2026-03-16"])
`,
      solution: `import pandas as pd


def daily_average(df):
    s = df.set_index("date")["orders"].asfreq("D")
    weeks = s.resample("W-MON", label="left", closed="left")
    return pd.DataFrame({"avg_orders": weeks.mean(), "coverage": weeks.count() / 7})


${READ_FR}
print(daily_average(df).loc["2026-03-02":"2026-03-16"])
`,
      dataFiles: FR,
      tests: `import csv as _csv
from datetime import date as _date, timedelta as _td

def _days():
    return {_date.fromisoformat(r["date"]): int(r["orders"]) for r in _csv.DictReader(open("/data/daily-fr.csv"))}

def _result():
    import pandas as _pd
    t = daily_average(_pd.read_csv("/data/daily-fr.csv", parse_dates=["date"]))
    return {k.strftime("%Y-%m-%d"): (float(r["avg_orders"]), float(r["coverage"])) for k, r in t.iterrows()}

def test_outage_week():
    """Week of 9 March 2026: the average uses its 4 days of data, and coverage is 4/7."""
    d = _days(); days = [_date(2026, 3, 9) + _td(i) for i in range(7)]
    have = [d[x] for x in days if x in d]
    avg, cov = _result()["2026-03-09"]
    assert abs(avg - sum(have) / len(have)) < 1e-9 and abs(cov - 4 / 7) < 1e-9, (avg, cov)

def test_christmas_zero_kept():
    """Week of 22 December 2025: Christmas Day's zero counts (7 days of data, a lower average)."""
    d = _days(); days = [_date(2025, 12, 22) + _td(i) for i in range(7)]
    avg, cov = _result()["2025-12-22"]
    assert cov == 1.0 and abs(avg - sum(d[x] for x in days) / 7) < 1e-9, (avg, cov)

def test_every_week():
    """Every week: the mean of the days with data, and coverage = days / 7."""
    d = _days(); got = _result()
    for k, (avg, cov) in got.items():
        start = _date.fromisoformat(k); have = [d[start + _td(i)] for i in range(7) if start + _td(i) in d]
        assert abs(avg - sum(have) / len(have)) < 1e-9 and abs(cov - len(have) / 7) < 1e-9, (k, avg, cov)
`,
      wrong: [
        `import pandas as pd\n\ndef daily_average(df):\n    s = df.set_index("date")["orders"].replace(0, float("nan")).asfreq("D")\n    w = s.resample("W-MON", label="left", closed="left")\n    return pd.DataFrame({"avg_orders": w.mean(), "coverage": w.count() / 7})\n`,
        `import pandas as pd\n\ndef daily_average(df):\n    s = df.set_index("date")["orders"].asfreq("D").fillna(0)\n    w = s.resample("W-MON", label="left", closed="left")\n    return pd.DataFrame({"avg_orders": w.mean(), "coverage": w.count() / 7})\n`,
      ],
      hints: ["fillna(0) is the bug: it invents seven days of data in a week that has four.", "mean() skips NaN by default; count() counts the days with data.", "Do not touch real zeros: replacing 0 by NaN would hide that the shop was closed."],
      docs: [["NaN vs 0", "NaN: unknown. 0: known to be nothing. Filling one with the other changes the story."], ["Coverage", "Show how much of each period the data cover; a reader can then judge a low week."]],
      takeaway: "Unknown is not nothing: keep the gap visible and say how much of the period you saw.",
      skill: "python.time-series-in-pandas.debug",
      objectives: { test_christmas_zero_kept: "python.data-validation.write" },
    },
    {
      id: "py5.forecast",
      version: 1,
      kind: "function",
      requires: ["pandas"],
      timeoutMs: 40000,
      title: "Naive forecasts without peeking",
      mobile: [],
      concepts: ["time-series-in-pandas", "reproducible-analysis"],
      goal: "Forecast daily sessions for November with two baselines that use only data up to 31 October, and measure their error.",
      instructions: [
        "Write forecasts(series, split, horizon) for a daily Series (calendar index) and a split date: the forecast covers the horizon days after split, using ONLY values up to split. Return a DataFrame with columns naive (the last value on or before split, repeated) and seasonal (seasonal naive: the value on the same weekday of the last observed week, y[T + h − 7k] with k = ceil(h / 7)).",
        "Write mae(actual, forecast). Compare the two baselines on 1–29 November 2026. Then try the tempting version y[t − 7] for every day: it reads November values to forecast November — leakage.",
        "Any real model must beat these baselines on the same chronological split before it is trusted.",
      ],
      starter: `import math
import pandas as pd


def forecasts(series, split, horizon):
    ...


def mae(actual, forecast):
    ...


${READ_FR}
s = df.set_index("date")["sessions"].asfreq("D")
f = forecasts(s, pd.Timestamp("2026-10-31"), 29)
actual = s.loc[f.index]
print(mae(actual, f["naive"]), mae(actual, f["seasonal"]))
`,
      solution: `import math
import pandas as pd


def forecasts(series, split, horizon):
    past = series.loc[:split]
    days = pd.date_range(split + pd.Timedelta(days=1), periods=horizon, freq="D")
    seasonal = []
    for h in range(1, horizon + 1):
        k = math.ceil(h / 7)
        seasonal.append(past.loc[split + pd.Timedelta(days=h - 7 * k)])
    return pd.DataFrame({"naive": past.dropna().iloc[-1], "seasonal": seasonal}, index=days)


def mae(actual, forecast):
    return float((pd.Series(actual).reset_index(drop=True) - pd.Series(forecast).reset_index(drop=True)).abs().mean())


${READ_FR}
s = df.set_index("date")["sessions"].asfreq("D")
f = forecasts(s, pd.Timestamp("2026-10-31"), 29)
actual = s.loc[f.index]
print(mae(actual, f["naive"]), mae(actual, f["seasonal"]))
`,
      dataFiles: FR,
      tests: `F = ${PY(T.fr.forecast)}

def _series():
    import pandas as _pd
    df = _pd.read_csv("/data/daily-fr.csv", parse_dates=["date"])
    return df.set_index("date")["sessions"].asfreq("D")

def test_errors():
    """On 1–29 November: naive MAE ≈ ${T.fr.forecast.naive_mae.toFixed(1)}, seasonal naive ≈ ${T.fr.forecast.snaive_mae.toFixed(1)} sessions."""
    import pandas as _pd
    s = _series(); split = _pd.Timestamp("2026-10-31")
    f = forecasts(s, split, 29)
    assert len(f) == 29 and str(f.index[0])[:10] == "2026-11-01"
    assert [int(v) for v in f["seasonal"].iloc[:7]] == F["snaive_first7"], list(f["seasonal"].iloc[:7])
    a = s.loc[f.index]
    assert abs(mae(a, f["naive"]) - F["naive_mae"]) < 1e-9 and abs(mae(a, f["seasonal"]) - F["snaive_mae"]) < 1e-9

def test_no_leakage():
    """Changing every value after the split (different at every test run) must not change a single forecast."""
    import pandas as _pd, random as _r
    s = _series(); split = _pd.Timestamp("2026-10-31")
    before = forecasts(s, split, 29)
    rnd = _r.Random(SEED)
    s2 = s.copy(); s2.loc[s2.index > split] = [rnd.randint(0, 99999) for _ in range(int((s2.index > split).sum()))]
    after = forecasts(s2, split, 29)
    assert before.equals(after), "the forecasts changed when only future values changed: they read the future"

def test_mae():
    """mae() is the mean absolute difference."""
    assert abs(mae([10, 20, 30], [12, 18, 33]) - 7 / 3) < 1e-12
`,
      wrong: [
        `import pandas as pd\n\ndef forecasts(series, split, horizon):\n    days = pd.date_range(split + pd.Timedelta(days=1), periods=horizon, freq="D")\n    return pd.DataFrame({"naive": series.loc[:split].iloc[-1], "seasonal": [series.loc[d - pd.Timedelta(days=7)] for d in days]}, index=days)\n\ndef mae(actual, forecast):\n    return float((pd.Series(actual).reset_index(drop=True) - pd.Series(forecast).reset_index(drop=True)).abs().mean())\n`,
      ],
      hints: ["past = series.loc[:split] contains only what was known on the split date.", "For horizon h (1, 2, …), k = ceil(h / 7) weeks back from the target day lands inside the past.", "The leakage test rewrites November with random numbers: an honest forecast does not notice."],
      docs: [["Chronological split", "Train on the past, test on what came after. A random split lets the model see days that follow the ones it predicts."], ["Baselines", "Naive (last value) and seasonal naive (same day last week): any model must beat them to be worth it."], ["MAE", "Mean absolute error, in the unit of the series (sessions); MAPE divides by the actual value (undefined on zero days)."]],
      takeaway: "The leaky version looks better (MAE ≈ 148 vs 242) — because it cheats.",
      skill: "python.time-series-in-pandas.write",
      objectives: { test_no_leakage: "python.reproducible-analysis.write" },
    },
    {
      id: "py5.logging",
      version: 1,
      kind: "function",
      title: "A loader that logs what it skips",
      mobile: ["py-err-3", "py-outils-1"],
      concepts: ["debugging-and-logging", "exception-handling", "csv-and-json-stdlib"],
      goal: "Read both shops' exports with one function, log every anomaly, and fail with a clear message when the file is not there.",
      instructions: [
        "Write load_daily(path, logger) returning a list of dictionaries {date, sessions, orders, revenue, spend} sorted by date. It must read both exports: comma-separated with ISO dates (daily-fr.csv) and semicolon-separated with DD.MM.YYYY dates and decimal commas (daily-de.csv). Detect the separator from the header line.",
        "Log with the logger: a WARNING \"duplicate day YYYY-MM-DD skipped\" for a day seen twice (keep the first), a WARNING \"missing day YYYY-MM-DD\" for each gap in the calendar, and an INFO line at the end with the number of days loaded.",
        "If the file does not exist, raise FileNotFoundError with a message naming the path (a scheduled script must fail loudly, not produce an empty report).",
      ],
      starter: `import csv
import logging
from datetime import date, datetime, timedelta


def load_daily(path, logger):
    ...


logging.basicConfig(level=logging.INFO, format="%(levelname)s %(message)s")
log = logging.getLogger("report")
rows = load_daily("/data/daily-de.csv", log)
print(len(rows), rows[0])
`,
      solution: `import csv
import logging
from datetime import date, datetime, timedelta


def load_daily(path, logger):
    try:
        f = open(path, newline="", encoding="utf-8")
    except FileNotFoundError:
        raise FileNotFoundError(f"daily export not found: {path}") from None
    with f:
        header = f.readline()
        sep = ";" if header.count(";") > header.count(",") else ","
        f.seek(0)
        rows = {}
        for r in csv.DictReader(f, delimiter=sep):
            text = r["date"].strip()
            d = datetime.strptime(text, "%d.%m.%Y").date() if "." in text else date.fromisoformat(text)
            if d in rows:
                logger.warning("duplicate day %s skipped", d.isoformat())
                continue
            num = lambda v: float(v.replace(",", ".")) if sep == ";" else float(v)
            rows[d] = {"date": d, "sessions": int(r["sessions"]), "orders": int(r["orders"]), "revenue": num(r["revenue"]), "spend": num(r["spend"])}
    days = sorted(rows)
    for a, b in zip(days, days[1:]):
        for i in range(1, (b - a).days):
            logger.warning("missing day %s", (a + timedelta(days=i)).isoformat())
    logger.info("%d days loaded from %s", len(days), path)
    return [rows[d] for d in days]


logging.basicConfig(level=logging.INFO, format="%(levelname)s %(message)s")
log = logging.getLogger("report")
rows = load_daily("/data/daily-de.csv", log)
print(len(rows), rows[0])
`,
      dataFiles: BOTH,
      tests: `import logging as _logging
FR = ${PY({ n: T.fr.days_present, missing: T.fr.missing, first: T.fr.first })}
DE = ${PY({ n: T.de.days_present, missing: T.de.missing, dups: T.de.duplicate_rows, first: T.de.first })}

class _Grab(_logging.Handler):
    def __init__(self):
        super().__init__(); self.records = []
    def emit(self, record):
        self.records.append((record.levelname, record.getMessage()))

def _run(path):
    log = _logging.getLogger("skilltrail-test-" + path); log.setLevel(_logging.DEBUG); log.propagate = False
    h = _Grab(); log.handlers = [h]
    return load_daily(path, log), h.records

def test_french_export():
    """daily-fr.csv: ${T.fr.days_present} days, three missing days logged as warnings, an info line at the end."""
    rows, rec = _run("/data/daily-fr.csv")
    assert len(rows) == FR["n"] and str(rows[0]["date"]) == FR["first"]
    assert [m for lv, m in rec if lv == "WARNING"] == [f"missing day {d}" for d in FR["missing"]], rec[:5]
    assert rec[-1][0] == "INFO"

def test_german_export():
    """daily-de.csv: semicolons and decimal commas read; one duplicate skipped and one missing day, both logged."""
    rows, rec = _run("/data/daily-de.csv")
    assert len(rows) == DE["n"] and str(rows[0]["date"]) == DE["first"]
    warns = [m for lv, m in rec if lv == "WARNING"]
    assert sum(m.startswith("duplicate day") for m in warns) == DE["dups"] and [m for m in warns if m.startswith("missing")] == [f"missing day {d}" for d in DE["missing"]], warns
    assert isinstance(rows[0]["revenue"], float) and rows == sorted(rows, key=lambda r: r["date"])

def test_generated_export():
    """A generated export (format, gaps and duplicates different at every test run)."""
    import random as _r
    from datetime import date, timedelta
    rnd = _r.Random(SEED)
    de = rnd.random() < 0.5
    start = date(2026, 1, 1) + timedelta(days=rnd.randrange(200))
    days = [start + timedelta(days=i) for i in range(60)]
    drop = set(rnd.sample(days[1:-1], 4))
    kept = [d for d in days if d not in drop]
    dup = rnd.sample(kept, 2)
    lines = ["date;sessions;orders;revenue;spend" if de else "date,sessions,orders,revenue,spend"]
    for d in kept + dup:
        if de:
            lines.append(f"{d.strftime('%d.%m.%Y')};100;3;123,45;10,50")
        else:
            lines.append(f"{d.isoformat()},100,3,123.45,10.50")
    open("/data/gen.csv", "w").write("\\n".join(lines) + "\\n")
    rows, rec = _run("/data/gen.csv")
    warns = [m for lv, m in rec if lv == "WARNING"]
    assert len(rows) == len(kept) and rows[0]["revenue"] == 123.45
    assert sorted(m for m in warns if m.startswith("missing")) == sorted(f"missing day {d.isoformat()}" for d in drop), warns
    assert sum(m.startswith("duplicate") for m in warns) == 2

def test_missing_file():
    """A missing file raises FileNotFoundError naming the path."""
    try:
        _run("/data/nope.csv")
    except FileNotFoundError as e:
        assert "/data/nope.csv" in str(e)
    else:
        raise AssertionError("no error for a missing file")
`,
      wrong: [
        `import csv\nfrom datetime import date, datetime\n\ndef load_daily(path, logger):\n    try:\n        f = open(path, newline="")\n    except FileNotFoundError:\n        return []\n    sep = ";" if ";" in f.readline() else ","\n    f.seek(0)\n    rows = []\n    for r in csv.DictReader(f, delimiter=sep):\n        t = r["date"]\n        d = datetime.strptime(t, "%d.%m.%Y").date() if "." in t else date.fromisoformat(t)\n        rows.append({"date": d, "sessions": int(r["sessions"]), "orders": int(r["orders"]), "revenue": float(r["revenue"].replace(",", ".")), "spend": float(r["spend"].replace(",", "."))})\n    logger.info("%d days", len(rows))\n    return sorted(rows, key=lambda r: r["date"])\n`,
      ],
      hints: ["Read the first line to choose the separator, then f.seek(0) and csv.DictReader(f, delimiter=sep).", "Keep rows in a dict keyed by date: a second occurrence is a duplicate; gaps are found between consecutive sorted days.", "logger.warning(\"missing day %s\", d.isoformat()) — let logging format the message."],
      docs: [["logging", "logger.warning / info / error write records that handlers send to the console or a file. In a scheduled job, the log is the only witness."], ["Fail loudly", "A script run by cron with nobody watching must raise (and log) on a missing file, never write an empty report."]],
      takeaway: "When nobody watches the run, the log is the report about the report.",
      skill: "python.debugging-and-logging.write",
      objectives: { test_missing_file: "python.exception-handling.write" },
    },
    {
      id: "py5.read-time",
      version: 1,
      kind: "questions",
      title: "Read time series without fooling yourself",
      mobile: [],
      concepts: ["time-series-in-pandas", "automation-and-scheduling"],
      goal: "Periods, gaps, seasonality, leakage — and what it takes for a script to really run every Monday.",
      instructions: ["Answer from what you did in this module."],
      questions: [
        { id: "q_mtd", prompt: "On 15 November you compare November so far with all of October. Revenue is down 50%. What is wrong?", options: ["Nothing: revenue fell", "Half a month vs a full month: compare month-to-date with the same days of October, or wait for the month to end", "Use a rolling 28-day window instead, and the comparison becomes valid against October", "Weeks should be used instead of months"], answer: 1, explain: "An incomplete period is compared only with the same span of another period.", skill: "python.time-series-in-pandas.interpret" },
        { id: "q_outage", prompt: "Three days of March have no rows. The weekly dashboard shows the lowest week of the year. Your note?", options: ["Demand collapsed", "The week has 4 days of data (a tracking outage): coverage 4/7; compare daily averages or exclude it, and say so", "Fill the gap with zeros so the totals are complete", "Delete the week from the history"], answer: 1, explain: "Missing is unknown, not zero. Show coverage; never fill gaps with zeros.", skill: "python.time-series-in-pandas.interpret" },
        { id: "q_bf", prompt: "Black Friday week is up 60% week-over-week. What do you compare it with?", options: ["Nothing else: +60% is the result", "The same week last year (year-over-year), because the season repeats every year", "The average of all weeks", "The previous Black Friday day only"], answer: 1, explain: "Seasonal peaks repeat yearly: week-over-week mixes the season with the performance.", skill: "python.time-series-in-pandas.interpret" },
        { id: "q_leak", prompt: "A model forecasts November with MAE 148, the honest seasonal naive 242. The model used y[t−7] for every November day. Verdict?", options: ["The model is better", "Leakage: for late November it reads November values unknown on 31 October; evaluate again with a chronological split", "MAE is the wrong metric", "Seasonal naive is not a real baseline"], answer: 1, explain: "A forecast may use only what was known at the split. Leaky evaluations look better precisely because they cheat.", skill: "python.time-series-in-pandas.interpret" },
        { id: "q_tz", prompt: "Payments are stored in UTC. A payment at 23:30 UTC on 28 March 2026 belongs to which Paris day?", options: ["28 March", "29 March (00:30 in Paris, UTC+1 that night)", "It depends on the server's clock", "Neither: the day of a payment is undefined"], answer: 1, explain: "Convert the moment to the reporting time zone with its real rules; the date can change.", skill: "python.dates-and-times.interpret" },
        { id: "q_cron", prompt: "Your weekly report is scheduled with cron on your laptop for Monday 7:00. What must you plan for?", options: ["Nothing: cron always runs", "The laptop may be asleep or off (the run is skipped), the working folder and Python environment must be set explicitly, and errors must go to a log file you read", "Cron needs a paid service", "Cron runs in the browser"], answer: 1, explain: "Local schedulers run only when the computer is on; they start with a minimal environment. Use absolute paths, the virtual environment's Python, and a log.", skill: "python.automation-and-scheduling.interpret" },
        { id: "q_ttest", prompt: "You t-test 13 weekly sessions of 2025 against 13 of 2026 as independent samples. The risk?", options: ["None", "Consecutive weeks are correlated (trend, season): the test overstates certainty", "The t-test needs normal data, so it is impossible", "Weeks must be converted to days first"], answer: 1, explain: "Time series values depend on their neighbours; independence is an assumption to check, not a default.", skill: "python.time-series-in-pandas.interpret" },
      ],
      hints: ["Same length? Complete?", "Unknown or zero?", "What was known on the split date?"],
      docs: [["Scheduling locally", "cron (macOS, Linux), launchd (macOS), Task Scheduler (Windows): they run a command at set times while the computer is on. Academy explains them; it does not run them."]],
      takeaway: "Periods, gaps, season, leakage, time zones: five ways a time series lies — and five checks.",
    },
  ],
};
