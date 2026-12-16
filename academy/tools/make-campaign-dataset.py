"""Generates the Module 3 dataset: a realistic, messy campaign export.

Fictional company and figures. Deterministic (seed 2026): running it again
gives the same file. The defects are deliberate and listed in DEFECTS so
that tests and the project brief can name them.

    python3 academy/tools/make-campaign-dataset.py academy/python/datasets/campaigns-2026-q3.csv
"""
import csv, random, sys
from datetime import date, timedelta

rnd = random.Random(2026)
CAMPAIGNS = [
    ("Search", "Brand terms"), ("Search", "Generic shoes"), ("Social", "Lookalike 1%"), ("Social", "Retargeting"),
    ("Email", "Newsletter"), ("Affiliates", "Coupon sites"), ("Display", "Prospecting banners"),
]
# channel: (click-through rate, conversion rate, cost per click in €)
BASE = {"Search": (0.045, 0.06, 1.3), "Social": (0.012, 0.025, 0.9), "Email": (0.08, 0.05, None), "Affiliates": (0.03, 0.07, 1.1), "Display": (0.004, 0.01, 0.7)}
rows = []
start = date(2026, 7, 6)
for week in range(13):
    d = start + timedelta(weeks=week)
    for channel, name in CAMPAIGNS:
        ctr, cvr, cpc = BASE[channel]
        impressions = rnd.randint(20_000, 160_000) if channel != "Email" else rnd.randint(8_000, 12_000)
        clicks = int(impressions * ctr * rnd.uniform(0.8, 1.2))
        conversions = int(clicks * cvr * rnd.uniform(0.6, 1.4))
        spend = round(clicks * cpc * rnd.uniform(0.85, 1.15), 2) if cpc else round(rnd.uniform(150, 220), 2)  # email: tool cost
        revenue = round(conversions * rnd.uniform(55, 85), 2)
        rows.append({"date": d.isoformat(), "campaign": name, "channel": channel, "spend": f"{spend:.2f}", "impressions": str(impressions), "clicks": str(clicks), "conversions": str(conversions), "revenue": f"{revenue:.2f}"})

# ---- Deliberate defects (each listed once, with the row it affects) ----
DEFECTS = []
def defect(i, what, **changes):
    rows[i].update(changes)
    DEFECTS.append((i, what))
defect(3, "channel written in lower case with a trailing space", channel="social ")
defect(10, "channel in capitals", channel="SEARCH")
defect(15, "spend typed with a euro sign, a space and a decimal comma", spend="€1 204,50")
defect(22, "missing spend", spend="")
defect(27, "missing conversions", conversions="")
defect(31, "negative spend (sign typo)", spend="-" + rows[31]["spend"])
defect(38, "date in DD/MM/YYYY format", date=date.fromisoformat(rows[38]["date"]).strftime("%d/%m/%Y"))
defect(44, "more conversions than clicks (tracking error)", conversions=str(int(rows[44]["clicks"]) + 25))
defect(50, "revenue 'n/a'", revenue="n/a")
rows.insert(60, dict(rows[59]))
DEFECTS.append((60, "exact duplicate of the previous row"))
total = {"date": "", "campaign": "TOTAL", "channel": "", "spend": "", "impressions": "", "clicks": "", "conversions": "", "revenue": ""}
rows.append(total)
DEFECTS.append((len(rows) - 1, "a TOTAL line added by the spreadsheet"))

with open(sys.argv[1], "w", newline="", encoding="utf-8") as f:
    w = csv.DictWriter(f, fieldnames=list(rows[0]))
    w.writeheader()
    w.writerows(rows)
print(f"{len(rows)} rows; defects: " + "; ".join(f"row {i + 2}: {what}" for i, what in DEFECTS))
