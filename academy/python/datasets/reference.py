"""Reference analysis of campaigns-2026-q3.csv, standard library only.

The rules below are the ones the Module 3 project states; any solution
(pandas or not) must reach the same figures. Kept independent of pandas on
purpose: it checks the dataset and the expected results before pandas is
available in the workspace.

Rules
1. Drop the spreadsheet's TOTAL line (campaign "TOTAL") and exact duplicate rows (keep the first).
2. channel: trimmed, capitalised ("social " → "Social", "SEARCH" → "Search").
3. date: YYYY-MM-DD or DD/MM/YYYY, stored as YYYY-MM-DD.
4. Amounts: "€1 204,50" style text is read (spaces removed, € removed, decimal comma).
5. A row is excluded from the KPIs, and reported, when spend, conversions or revenue
   is missing or unreadable, spend is negative, or conversions exceed clicks.
6. KPIs per channel on the remaining rows: totals; CTR % = clicks / impressions × 100;
   conversion rate % = conversions / clicks × 100; CPA = spend / conversions;
   ROAS = revenue / spend. Rounded to 2 decimals at the end.
"""
import csv, json, sys
from datetime import date, datetime


def amount(text):
    t = (text or "").replace(" ", "").replace(" ", "").removeprefix("€")
    if t.count(",") == 1 and "." not in t:
        t = t.replace(",", ".")
    return float(t)


def analyse(path):
    with open(path, newline="", encoding="utf-8") as f:
        raw = list(csv.DictReader(f))
    rows, seen, dropped = [], set(), {"total_line": 0, "duplicates": 0}
    for r in raw:
        if r["campaign"].strip().upper() == "TOTAL":
            dropped["total_line"] += 1
            continue
        key = tuple(r.values())
        if key in seen:
            dropped["duplicates"] += 1
            continue
        seen.add(key)
        rows.append(r)
    clean, problems = [], []
    for i, r in enumerate(rows):
        channel = r["channel"].strip().capitalize()
        d = r["date"].strip()
        d = datetime.strptime(d, "%d/%m/%Y").date().isoformat() if "/" in d else date.fromisoformat(d).isoformat()
        why = []
        try:
            spend = amount(r["spend"])
            if spend < 0:
                why.append("negative spend")
        except ValueError:
            why.append("missing spend")
        try:
            conv = int(r["conversions"])
        except ValueError:
            why.append("missing conversions")
            conv = None
        try:
            revenue = amount(r["revenue"])
        except ValueError:
            why.append("missing revenue")
        if conv is not None and conv > int(r["clicks"]):
            why.append("conversions exceed clicks")
        if why:
            problems.append({"date": d, "campaign": r["campaign"], "channel": channel, "problems": why})
            continue
        clean.append({"date": d, "channel": channel, "spend": spend, "impressions": int(r["impressions"]), "clicks": int(r["clicks"]), "conversions": conv, "revenue": revenue})
    by = {}
    for r in clean:
        t = by.setdefault(r["channel"], {"spend": 0.0, "impressions": 0, "clicks": 0, "conversions": 0, "revenue": 0.0})
        for k in t:
            t[k] += r[k]
    kpis = {}
    for ch in sorted(by):
        t = by[ch]
        kpis[ch] = {
            "spend": round(t["spend"], 2), "impressions": t["impressions"], "clicks": t["clicks"], "conversions": t["conversions"], "revenue": round(t["revenue"], 2),
            "ctr": round(t["clicks"] / t["impressions"] * 100, 2), "conversion_rate": round(t["conversions"] / t["clicks"] * 100, 2),
            "cpa": round(t["spend"] / t["conversions"], 2) if t["conversions"] else None, "roas": round(t["revenue"] / t["spend"], 2) if t["spend"] else None,
        }
    return {"rows_in_file": len(raw), "dropped": dropped, "rows_used": len(clean), "problems": problems, "channels": kpis,
            "weeks": len({r["date"] for r in clean}), "spend_excluded_rows": len(problems)}


if __name__ == "__main__":
    print(json.dumps(analyse(sys.argv[1]), indent=1, ensure_ascii=False))
