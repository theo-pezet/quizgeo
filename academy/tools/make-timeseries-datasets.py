"""Generates the Module 5 datasets (Dates, Time Series & Automation) and
Project 4's two exports. Fictional shops. Deterministic (seeds below).

    python3 academy/tools/make-timeseries-datasets.py academy/python/datasets/timeseries

- daily-fr.csv (seed 5101): one row per day, 2025-09-01 to 2026-11-29 —
  date, sessions, orders, revenue, spend. Weekly pattern (weekends), a slow
  trend, Black Friday (2025-11-28), and deliberate cases:
    * 2026-03-10 to 2026-03-12: tracking outage — the rows are MISSING
      (no data, not zero);
    * 2025-12-25: shop closed — orders and revenue are a TRUE ZERO;
    * the export ends on a Sunday, so the last ISO week is complete, but
      the last calendar month (November 2026) is complete only to the 29th.
- daily-de.csv (seed 5102): another shop's export, other conventions —
  semicolon separator, decimal comma, dates DD.MM.YYYY, 2026-01-05 to
  2026-11-22, one day exported twice and one missing day (2026-06-17).
- payments-utc.csv (seed 5103): payment timestamps in UTC (ISO 8601, "Z")
  from 2026-03-27 to 2026-03-31 and 2026-10-23 to 2026-10-27, around the two
  daylight-saving changes in Paris (29 March, 25 October 2026).
"""
import csv, math, os, random, sys
from datetime import date, datetime, timedelta, timezone

out = sys.argv[1] if len(sys.argv) > 1 else "academy/python/datasets/timeseries"
os.makedirs(out, exist_ok=True)
WEEKDAY = [1.0, 0.97, 0.95, 0.98, 1.05, 1.22, 1.15]  # Monday … Sunday


def shop(seed, start, end, base_sessions, conv, basket, cpc_share):
    r = random.Random(seed)
    rows, d = [], start
    while d <= end:
        t = (d - start).days
        season = 1 + 0.08 * math.sin(2 * math.pi * (d.timetuple().tm_yday - 300) / 365)
        sessions = int(base_sessions * (1 + 0.0006 * t) * WEEKDAY[d.weekday()] * season * r.uniform(0.9, 1.1))
        rate = conv * r.uniform(0.85, 1.15)
        if d == date(2025, 11, 28):  # Black Friday
            sessions, rate = int(sessions * 2.4), rate * 1.6
        orders = int(sessions * rate)
        revenue = round(orders * basket * r.uniform(0.9, 1.1), 2)
        spend = round(sessions * cpc_share * r.uniform(0.9, 1.1), 2)
        if d == date(2025, 12, 25):  # closed: a true zero
            sessions, orders, revenue = int(sessions * 0.2), 0, 0.0
        rows.append({"date": d, "sessions": sessions, "orders": orders, "revenue": revenue, "spend": spend})
        d += timedelta(days=1)
    return rows


fr = [r for r in shop(5101, date(2025, 9, 1), date(2026, 11, 29), 2400, 0.021, 64, 0.32) if not date(2026, 3, 10) <= r["date"] <= date(2026, 3, 12)]
with open(os.path.join(out, "daily-fr.csv"), "w", newline="", encoding="utf-8") as f:
    w = csv.writer(f, lineterminator="\n")
    w.writerow(["date", "sessions", "orders", "revenue", "spend"])
    for r in fr:
        w.writerow([r["date"].isoformat(), r["sessions"], r["orders"], f"{r['revenue']:.2f}", f"{r['spend']:.2f}"])

de = [r for r in shop(5102, date(2026, 1, 5), date(2026, 11, 22), 1300, 0.026, 71, 0.28) if r["date"] != date(2026, 6, 17)]
de.insert(100, dict(de[99]))  # one day exported twice
with open(os.path.join(out, "daily-de.csv"), "w", newline="", encoding="utf-8") as f:
    w = csv.writer(f, delimiter=";", lineterminator="\n")
    w.writerow(["date", "sessions", "orders", "revenue", "spend"])
    for r in de:
        w.writerow([r["date"].strftime("%d.%m.%Y"), r["sessions"], r["orders"], f"{r['revenue']:.2f}".replace(".", ","), f"{r['spend']:.2f}".replace(".", ",")])

r = random.Random(5103)
rows = []
for day0 in (datetime(2026, 3, 27, tzinfo=timezone.utc), datetime(2026, 10, 23, tzinfo=timezone.utc)):
    for minute in range(0, 5 * 24 * 60, 7):
        if r.random() < 0.35:
            ts = day0 + timedelta(minutes=minute, seconds=r.randrange(60))
            rows.append({"paid_at": ts.strftime("%Y-%m-%dT%H:%M:%SZ"), "amount": f"{round(60 * math.exp(r.gauss(0, 0.5)), 2):.2f}"})
with open(os.path.join(out, "payments-utc.csv"), "w", newline="", encoding="utf-8") as f:
    w = csv.DictWriter(f, fieldnames=["paid_at", "amount"], lineterminator="\n")
    w.writeheader()
    w.writerows(rows)
print("written to", out)
