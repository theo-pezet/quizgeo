"""Reference results for Module 5 and Project 4 — standard library only.

    python3 academy/python/datasets/timeseries_reference.py academy/python/datasets/timeseries > academy/python/datasets/timeseries.expected.json

Conventions:
- weeks are ISO weeks, Monday to Sunday; a week is COMPLETE when its 7 days
  are present; week-over-week compares the last complete week with the one
  before; ratios come from totals;
- a missing day is not a zero: sums over a period with missing days are
  flagged incomplete, and a 7-day rolling mean is undefined (None) when one
  of its 7 calendar days is missing;
- months: a month is complete when all its calendar days are present;
- forecasts: split at the end of 2026-10-31; the test period is 2026-11-01 to
  2026-11-29; a forecast for a test day uses only data up to the split.
  Variable: daily sessions. Naive: the last value before the split. Seasonal naive: the value on the
  same weekday of the last week before the split (y[T + h − 7k], k = ceil(h / 7)).
- local days: Europe/Paris (zoneinfo), converted from UTC timestamps.
"""
import csv, json, math, sys
from datetime import date, datetime, timedelta, timezone
from zoneinfo import ZoneInfo

DIR = sys.argv[1] if len(sys.argv) > 1 else "academy/python/datasets/timeseries"


def read_fr():
    with open(f"{DIR}/daily-fr.csv", newline="", encoding="utf-8") as f:
        return {date.fromisoformat(r["date"]): {"sessions": int(r["sessions"]), "orders": int(r["orders"]), "revenue": float(r["revenue"]), "spend": float(r["spend"])} for r in csv.DictReader(f)}


def read_de():
    rows, dups = {}, 0
    with open(f"{DIR}/daily-de.csv", newline="", encoding="utf-8") as f:
        for r in csv.DictReader(f, delimiter=";"):
            d = datetime.strptime(r["date"], "%d.%m.%Y").date()
            rec = {"sessions": int(r["sessions"]), "orders": int(r["orders"]), "revenue": float(r["revenue"].replace(",", ".")), "spend": float(r["spend"].replace(",", "."))}
            if d in rows:
                dups += 1
                continue
            rows[d] = rec
    return rows, dups


def weeks(data):
    by = {}
    for d, v in data.items():
        monday = d - timedelta(days=d.weekday())
        w = by.setdefault(monday, {"days": 0, "sessions": 0, "orders": 0, "revenue": 0.0, "spend": 0.0})
        w["days"] += 1
        for k in ("sessions", "orders", "revenue", "spend"):
            w[k] += v[k]
    return {m.isoformat(): {**w, "revenue": round(w["revenue"], 2), "spend": round(w["spend"], 2), "complete": w["days"] == 7} for m, w in sorted(by.items())}


def wow(ws):
    full = [k for k, w in ws.items() if w["complete"]]
    a, b = ws[full[-2]], ws[full[-1]]
    ch = lambda k: b[k] / a[k] - 1
    return {"week": full[-1], "previous": full[-2], "orders": ch("orders"), "revenue": ch("revenue"), "sessions": ch("sessions"),
            "conversion_rate": b["orders"] / b["sessions"] - a["orders"] / a["sessions"], "this": b, "before": a}


def summary(data):
    first, last = min(data), max(data)
    all_days = [first + timedelta(days=i) for i in range((last - first).days + 1)]
    return {"first": first.isoformat(), "last": last.isoformat(), "days_expected": len(all_days), "days_present": len(data),
            "missing": [d.isoformat() for d in all_days if d not in data], "zero_orders": [d.isoformat() for d in sorted(data) if data[d]["orders"] == 0]}


out = {}
fr = read_fr()
out["fr"] = summary(fr)
ws = weeks(fr)
out["fr"]["weeks"] = ws
out["fr"]["incomplete_weeks"] = [k for k, w in ws.items() if not w["complete"]]
out["fr"]["wow"] = wow(ws)

# Rolling 7-day mean of sessions on the calendar: undefined if a day is missing.
first, last = min(fr), max(fr)
cal = [first + timedelta(days=i) for i in range((last - first).days + 1)]
roll = {}
for i, d in enumerate(cal):
    win = cal[i - 6:i + 1] if i >= 6 else None
    roll[d.isoformat()] = None if win is None or any(x not in fr for x in win) else sum(fr[x]["sessions"] for x in win) / 7
out["fr"]["rolling7_last"] = roll[last.isoformat()]
out["fr"]["rolling7_undefined_days"] = sum(1 for d, v in roll.items() if v is None)
out["fr"]["rolling7_sample"] = {k: roll[k] for k in ("2026-03-09", "2026-03-13", "2026-03-18", "2026-03-19", "2026-11-29")}

# Months.
months = {}
for d, v in fr.items():
    m = months.setdefault(d.strftime("%Y-%m"), {"days": 0, "revenue": 0.0, "orders": 0, "sessions": 0})
    m["days"] += 1
    m["revenue"] += v["revenue"]
    m["orders"] += v["orders"]
    m["sessions"] += v["sessions"]
for k, m in months.items():
    y, mo = map(int, k.split("-"))
    ndays = ((date(y + (mo == 12), mo % 12 + 1, 1)) - date(y, mo, 1)).days
    m["revenue"] = round(m["revenue"], 2)
    m["calendar_days"] = ndays
    m["complete"] = m["days"] == ndays
out["fr"]["months"] = months
out["fr"]["mom_revenue_2026_10"] = months["2026-10"]["revenue"] / months["2026-09"]["revenue"] - 1

# Forecasts (sessions), split after 2026-10-31.
T = date(2026, 10, 31)
test = [d for d in sorted(fr) if T < d <= date(2026, 11, 29)]
last_value = fr[T]["sessions"]
def seasonal(d):
    h = (d - T).days
    return fr[d - timedelta(days=7 * math.ceil(h / 7))]["sessions"]
naive = [last_value for d in test]
snaive = [seasonal(d) for d in test]
leaky = [fr[d - timedelta(days=7)]["sessions"] for d in test]  # uses test data: NOT a valid forecast
actual = [fr[d]["sessions"] for d in test]
mae = lambda f: sum(abs(a - b) for a, b in zip(actual, f)) / len(actual)
mape = lambda f: 100 * sum(abs(a - b) / a for a, b in zip(actual, f)) / len(actual)
out["fr"]["forecast"] = {"split": T.isoformat(), "test_days": len(test), "naive_mae": mae(naive), "snaive_mae": mae(snaive), "leaky_mae": mae(leaky),
                         "naive_mape": mape(naive), "snaive_mape": mape(snaive), "snaive_first7": snaive[:7]}

# German export.
de, dups = read_de()
out["de"] = summary(de)
out["de"]["duplicate_rows"] = dups
wde = weeks(de)
out["de"]["incomplete_weeks"] = [k for k, w in wde.items() if not w["complete"]]
out["de"]["wow"] = wow(wde)

# Payments: UTC → Paris local days.
paris = ZoneInfo("Europe/Paris")
pay = []
with open(f"{DIR}/payments-utc.csv", newline="", encoding="utf-8") as f:
    for r in csv.DictReader(f):
        ts = datetime.strptime(r["paid_at"], "%Y-%m-%dT%H:%M:%SZ").replace(tzinfo=timezone.utc)
        pay.append((ts, float(r["amount"])))
local, utc = {}, {}
for ts, a in pay:
    for target, key in ((local, ts.astimezone(paris).date().isoformat()), (utc, ts.date().isoformat())):
        t = target.setdefault(key, [0, 0.0])
        t[0] += 1
        t[1] += a
out["payments"] = {"n": len(pay), "paris_days": {k: {"count": v[0], "amount": round(v[1], 2)} for k, v in sorted(local.items())},
                   "utc_days": {k: {"count": v[0], "amount": round(v[1], 2)} for k, v in sorted(utc.items())},
                   "hours_in_day": {d: (datetime.fromisoformat(d).replace(tzinfo=paris) + timedelta(days=1)).replace(tzinfo=None) and
                                    round(((datetime.fromisoformat(d) + timedelta(days=1)).replace(tzinfo=paris).astimezone(timezone.utc) - datetime.fromisoformat(d).replace(tzinfo=paris).astimezone(timezone.utc)).total_seconds() / 3600)
                                    for d in ("2026-03-28", "2026-03-29", "2026-10-25")}}
print(json.dumps(out, indent=1))
