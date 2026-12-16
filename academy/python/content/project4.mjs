// Project 4 — Weekly Report Automation (Forge tranche 5). A multi-file
// program that turns a daily export into a weekly marketing report (KPI
// table, chart, Markdown and static HTML, anomaly log), works on two shops'
// exports, and is meant to run every Monday on the learner's computer.
// Academy runs it in the workspace like any project; it never schedules
// anything, never shows the generated HTML as a live page (the report is a
// file in the runner, or on the learner's disk after export).

import { TS_EXPECTED as T } from "../datasets/timeseries-expected.mjs";

const pct = (x) => (x >= 0 ? "+" : "−") + Math.abs(x * 100).toFixed(1) + "%";

const LOAD = String.raw`"""Loading a daily export (given): both formats, anomalies logged."""
import csv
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
            num = (lambda v: float(v.replace(",", "."))) if sep == ";" else float
            rows[d] = {"date": d, "sessions": int(r["sessions"]), "orders": int(r["orders"]), "revenue": num(r["revenue"]), "spend": num(r["spend"])}
    days = sorted(rows)
    for a, b in zip(days, days[1:]):
        for i in range(1, (b - a).days):
            logger.warning("missing day %s", (a + timedelta(days=i)).isoformat())
    logger.info("%d days loaded from %s", len(days), path)
    return [rows[d] for d in days]
`;

const PERIODS_TODO = String.raw`"""Report periods (to write)."""
from datetime import date, timedelta


def report_weeks(today):
    """The last complete ISO week (Monday–Sunday) ending before today, and
    the week before it: ((start, end), (start, end)), dates included."""
    raise NotImplementedError
`;

const PERIODS_MODEL = String.raw`"""Report periods (model version)."""
from datetime import date, timedelta


def report_weeks(today):
    monday = today - timedelta(days=today.weekday()) - timedelta(days=7)
    week = (monday, monday + timedelta(days=6))
    previous = (monday - timedelta(days=7), monday - timedelta(days=1))
    return week, previous
`;

const KPIS_TODO = String.raw`"""Weekly KPIs (to write). Ratios come from totals."""


def week_totals(rows, start, end):
    """Totals of the rows whose date is between start and end (included):
    {"days", "sessions", "orders", "revenue", "spend", "complete",
     "conversion_rate", "aov", "roas"} — complete when all its days are
    present; conversion_rate = orders / sessions, aov = revenue / orders,
    roas = revenue / spend (None when the denominator is 0)."""
    raise NotImplementedError


def changes(this, before):
    """Relative change of sessions, orders and revenue (None if before is 0),
    and the change of conversion_rate in points (as a fraction)."""
    raise NotImplementedError
`;

const KPIS_MODEL = String.raw`"""Weekly KPIs (model version)."""


def _ratio(a, b):
    return a / b if b else None


def week_totals(rows, start, end):
    sel = [r for r in rows if start <= r["date"] <= end]
    t = {k: sum(r[k] for r in sel) for k in ("sessions", "orders", "revenue", "spend")}
    t["revenue"], t["spend"] = round(t["revenue"], 2), round(t["spend"], 2)
    t["days"] = len(sel)
    t["complete"] = len(sel) == (end - start).days + 1
    t["conversion_rate"] = _ratio(t["orders"], t["sessions"])
    t["aov"] = _ratio(t["revenue"], t["orders"])
    t["roas"] = _ratio(t["revenue"], t["spend"])
    return t


def changes(this, before):
    out = {k: (this[k] / before[k] - 1 if before[k] else None) for k in ("sessions", "orders", "revenue")}
    cr = (this["conversion_rate"], before["conversion_rate"])
    out["conversion_rate"] = cr[0] - cr[1] if None not in cr else None
    return out
`;

const CHECKS = String.raw`"""Anomalies worth a human look (given). Thresholds come from config.json."""
from datetime import timedelta


def anomalies(rows, week, this, ch, config):
    found = []
    have = {r["date"] for r in rows}
    start, end = week
    for i in range((end - start).days + 1):
        d = start + timedelta(days=i)
        if d not in have:
            found.append(f"{d.isoformat()}: no data (missing day — not a zero)")
    for r in rows:
        if start <= r["date"] <= end and r["orders"] == 0:
            found.append(f"{r['date'].isoformat()}: zero orders (closed? tracking?)")
    limit = config["alert_change"]
    for k in ("sessions", "orders", "revenue"):
        if ch.get(k) is not None and abs(ch[k]) > limit:
            found.append(f"{k} {ch[k]:+.1%} week-over-week (alert above ±{limit:.0%})")
    if not this["complete"]:
        found.append("the week is incomplete: compare with care")
    return found
`;

const CHARTS = String.raw`"""Chart of the last complete weeks (given)."""
import os
from datetime import timedelta

import matplotlib

matplotlib.use("Agg")
import matplotlib.pyplot as plt


def weeks_chart(weeks, path):
    """weeks: [(monday, totals)] oldest first. Bars of orders, a line of revenue."""
    labels = [m.strftime("%d %b") for m, _ in weeks]
    fig, ax = plt.subplots(figsize=(7, 3))
    ax.bar(labels, [t["orders"] for _, t in weeks], color="#3b6ea5", label="Orders")
    ax.set_ylim(bottom=0)
    ax.set_ylabel("Orders per week")
    ax2 = ax.twinx()
    ax2.plot(labels, [t["revenue"] for _, t in weeks], color="#c0392b", marker="o", label="Revenue (€)")
    ax2.set_ylim(bottom=0)
    ax2.set_ylabel("Revenue (€)")
    ax.set_title("Last complete weeks")
    fig.tight_layout()
    os.makedirs(os.path.dirname(path) or ".", exist_ok=True)
    fig.savefig(path, dpi=110)
    plt.close(fig)
    return path
`;

const RENDER = String.raw`"""Markdown and static HTML (given). Every value is escaped; the HTML has
no script, no external resource: it is safe to open or to e-mail."""
import html


def fmt_change(x):
    return "n/a" if x is None else f"{x:+.1%}"


def table_rows(this, before, ch):
    return [
        ("Sessions", f"{this['sessions']:,}", f"{before['sessions']:,}", fmt_change(ch["sessions"])),
        ("Orders", f"{this['orders']:,}", f"{before['orders']:,}", fmt_change(ch["orders"])),
        ("Revenue (€)", f"{this['revenue']:,.2f}", f"{before['revenue']:,.2f}", fmt_change(ch["revenue"])),
        ("Conversion rate", f"{this['conversion_rate']:.2%}", f"{before['conversion_rate']:.2%}", "n/a" if ch["conversion_rate"] is None else f"{100 * ch['conversion_rate']:+.2f} pts"),
        ("Average order (€)", f"{this['aov']:.2f}", f"{before['aov']:.2f}", ""),
        ("ROAS", f"{this['roas']:.2f}", f"{before['roas']:.2f}", ""),
    ]


def markdown(shop, week, previous, rows, notes, chart):
    out = [f"# {shop} — weekly report, {week[0]:%d %b} to {week[1]:%d %b %Y}", "", f"Compared with {previous[0]:%d %b} to {previous[1]:%d %b}.", "",
           "| KPI | This week | Previous | Change |", "|---|---|---|---|"]
    out += [f"| {a} | {b} | {c} | {d} |" for a, b, c, d in rows]
    out += ["", f"![Last weeks]({chart})", "", "## To check", ""] + ([f"- {n}" for n in notes] or ["- Nothing unusual."])
    return "\n".join(out) + "\n"


def html_page(shop, week, previous, rows, notes, chart):
    e = html.escape
    cells = "".join(f"<tr><td>{e(a)}</td><td>{e(b)}</td><td>{e(c)}</td><td>{e(d)}</td></tr>" for a, b, c, d in rows)
    items = "".join(f"<li>{e(n)}</li>" for n in notes) or "<li>Nothing unusual.</li>"
    return f"""<!DOCTYPE html>
<html lang="en"><head><meta charset="utf-8"><title>{e(shop)} — weekly report</title>
<style>body{{font:15px/1.5 system-ui,sans-serif;max-width:760px;margin:2rem auto;padding:0 1rem}}table{{border-collapse:collapse}}td,th{{border-bottom:1px solid #ddd;padding:.3rem .8rem;text-align:right}}td:first-child,th:first-child{{text-align:left}}</style></head>
<body><h1>{e(shop)} — week of {week[0]:%d %b %Y}</h1><p>{week[0]:%d %b} to {week[1]:%d %b}, compared with {previous[0]:%d %b} to {previous[1]:%d %b}.</p>
<table><tr><th>KPI</th><th>This week</th><th>Previous</th><th>Change</th></tr>{cells}</table>
<p><img src="{e(chart)}" alt="Orders and revenue of the last complete weeks" width="700"></p>
<h2>To check</h2><ul>{items}</ul></body></html>
"""
`;

const MAIN = String.raw`"""Weekly marketing report.

    python main.py                                  # data/daily-fr.csv, last complete week
    python main.py --data data/daily-de.csv --shop "Brightleaf DE"
    python main.py --today 2026-11-30 --out reports

Writes OUT/report-YYYY-MM-DD.md, .html, the chart and appends to OUT/report.log.
Exit code 0 on success, 1 on an error (logged), so a scheduler can tell.
"""
import argparse
import json
import logging
import os
import sys
from datetime import date, timedelta

from weekly.charts import weeks_chart
from weekly.checks import anomalies
from weekly.kpis import changes, week_totals
from weekly.load import load_daily
from weekly.periods import report_weeks
from weekly.render import html_page, markdown, table_rows


def parse_args(argv):
    p = argparse.ArgumentParser(description="Weekly marketing report")
    p.add_argument("--data", default="data/daily-fr.csv")
    p.add_argument("--shop", default=None)
    p.add_argument("--today", default=None, help="report date YYYY-MM-DD (default: the day after the export's last day)")
    p.add_argument("--out", default="outputs")
    p.add_argument("--config", default="config.json")
    return p.parse_args(argv)


def run(args, logger):
    with open(args.config, encoding="utf-8") as f:
        config = json.load(f)
    rows = load_daily(args.data, logger)
    if not rows:
        raise ValueError(f"no data in {args.data}")
    today = date.fromisoformat(args.today) if args.today else rows[-1]["date"] + timedelta(days=1)
    week, previous = report_weeks(today)
    this, before = week_totals(rows, *week), week_totals(rows, *previous)
    if before["days"] == 0 or this["days"] == 0:
        raise ValueError(f"no data for the weeks {previous[0]} to {week[1]}: is the export up to date?")
    ch = changes(this, before)
    notes = anomalies(rows, week, this, ch, config)
    history = []
    for k in range(config["weeks_in_chart"] - 1, -1, -1):
        s = week[0] - timedelta(days=7 * k)
        t = week_totals(rows, s, s + timedelta(days=6))
        if t["complete"]:
            history.append((s, t))
    os.makedirs(args.out, exist_ok=True)
    stem = f"report-{week[0].isoformat()}"
    chart = weeks_chart(history, os.path.join(args.out, stem + ".png"))
    shop = args.shop or config["shop"]
    rows_ = table_rows(this, before, ch)
    for ext, text in (("md", markdown(shop, week, previous, rows_, notes, os.path.basename(chart))), ("html", html_page(shop, week, previous, rows_, notes, os.path.basename(chart)))):
        with open(os.path.join(args.out, f"{stem}.{ext}"), "w", encoding="utf-8") as f:
            f.write(text)
    logger.info("report written: %s (%d notes)", os.path.join(args.out, stem + ".md"), len(notes))
    print(markdown(shop, week, previous, rows_, notes, os.path.basename(chart)))
    return 0


def main(argv=None):
    args = parse_args(sys.argv[1:] if argv is None else argv)
    os.makedirs(args.out, exist_ok=True)
    logger = logging.getLogger("weekly")
    logger.setLevel(logging.INFO)
    logger.handlers = [logging.FileHandler(os.path.join(args.out, "report.log"), encoding="utf-8"), logging.StreamHandler(sys.stderr)]
    for h in logger.handlers:
        h.setFormatter(logging.Formatter("%(asctime)s %(levelname)s %(message)s"))
    try:
        return run(args, logger)
    except Exception as e:
        logger.error("report failed: %s", e)
        return 1


if __name__ == "__main__":
    sys.exit(main())
`;

const TESTS = String.raw`"""Tests on hand-made data (not the exports). Plain functions and assert:
they run with pytest on your computer (python -m pytest) and with the
workspace's small test runner."""
import json
import math
import os
import tempfile
from datetime import date, timedelta

from weekly.kpis import changes, week_totals
from weekly.periods import report_weeks
from weekly.render import html_page, table_rows


def close(a, b):
    return math.isclose(a, b, rel_tol=1e-9, abs_tol=1e-12)


def days(start, n, orders=10, skip=()):
    out = []
    for i in range(n):
        d = start + timedelta(days=i)
        if d not in skip:
            out.append({"date": d, "sessions": 500, "orders": orders, "revenue": 600.0, "spend": 120.0})
    return out


def test_weeks_from_monday_and_wednesday():
    assert report_weeks(date(2026, 11, 30)) == ((date(2026, 11, 23), date(2026, 11, 29)), (date(2026, 11, 16), date(2026, 11, 22)))
    assert report_weeks(date(2026, 12, 2))[0] == (date(2026, 11, 23), date(2026, 11, 29))


def test_totals_and_ratios_from_totals():
    rows = days(date(2026, 11, 23), 7) + [{"date": date(2026, 11, 30), "sessions": 1, "orders": 1, "revenue": 1.0, "spend": 1.0}]
    rows[0]["orders"] = 40  # one strong day
    t = week_totals(rows, date(2026, 11, 23), date(2026, 11, 29))
    assert (t["days"], t["sessions"], t["orders"], t["complete"]) == (7, 3500, 100, True)
    assert close(t["conversion_rate"], 100 / 3500)
    assert close(t["aov"], 4200 / 100) and close(t["roas"], 4200 / 840)


def test_missing_day_is_incomplete_not_zero():
    rows = days(date(2026, 11, 23), 7, skip={date(2026, 11, 25)})
    t = week_totals(rows, date(2026, 11, 23), date(2026, 11, 29))
    assert t["days"] == 6 and t["complete"] is False and t["orders"] == 60


def test_changes():
    a = week_totals(days(date(2026, 11, 16), 7, orders=10), date(2026, 11, 16), date(2026, 11, 22))
    b = week_totals(days(date(2026, 11, 23), 7, orders=12), date(2026, 11, 23), date(2026, 11, 29))
    ch = changes(b, a)
    assert close(ch["orders"], 0.2) and close(ch["sessions"], 0)
    assert close(ch["conversion_rate"], 84 / 3500 - 70 / 3500)
    assert changes(b, dict(a, orders=0))["orders"] is None


def test_html_is_escaped():
    t = week_totals(days(date(2026, 11, 23), 7), date(2026, 11, 23), date(2026, 11, 29))
    page = html_page("<script>alert(1)</script>", (date(2026, 11, 23), date(2026, 11, 29)), (date(2026, 11, 16), date(2026, 11, 22)), table_rows(t, t, changes(t, t)), ["<b>x</b>"], "c.png")
    assert "<script>" not in page and "&lt;script&gt;" in page and "&lt;b&gt;" in page


def test_end_to_end_on_both_formats():
    import main
    for sep in (",", ";"):
        tmp = tempfile.mkdtemp()
        start = date(2026, 10, 5)
        lines = ["date;sessions;orders;revenue;spend" if sep == ";" else "date,sessions,orders,revenue,spend"]
        for i in range(56):
            d = start + timedelta(days=i)
            ds = d.strftime("%d.%m.%Y") if sep == ";" else d.isoformat()
            lines.append(sep.join([ds, "400", "9", "540,00" if sep == ";" else "540.00", "90,00" if sep == ";" else "90.00"]))
        data, cfg, out = os.path.join(tmp, "export.csv"), os.path.join(tmp, "config.json"), os.path.join(tmp, "out")
        with open(data, "w") as f:
            f.write("\n".join(lines) + "\n")
        with open(cfg, "w") as f:
            json.dump({"shop": "Test shop", "alert_change": 0.3, "weeks_in_chart": 4}, f)
        assert main.main(["--data", data, "--config", cfg, "--out", out]) == 0, sep
        with open(os.path.join(out, "report-2026-11-23.md")) as f:
            assert "| Orders | 63 | 63 | +0.0% |" in f.read()
        assert os.path.exists(os.path.join(out, "report-2026-11-23.html"))
        assert main.main(["--data", os.path.join(tmp, "nope.csv"), "--config", cfg, "--out", out]) == 1
        with open(os.path.join(out, "report.log")) as f:
            assert "report failed" in f.read()
`;

const README = String.raw`# Weekly Report Automation

A Skilltrail project (Python Workspace, Module 5). Turns a daily export into
a weekly marketing report: KPI table, chart, Markdown and static HTML, and a
list of things to check. Works with both shops' exports (comma and ISO
dates; semicolon, decimal comma and DD.MM.YYYY dates).

## Run it

    python -m venv .venv
    source .venv/bin/activate          # Windows: .venv\Scripts\activate
    pip install -r requirements.txt
    python main.py                     # data/daily-fr.csv → outputs/
    python main.py --data data/daily-de.csv --shop "Brightleaf DE"
    python -m pytest

Without --today, the report covers the last complete week before the day
after the export's last day — the same result on any computer, any day.
On a real schedule, pass nothing and point --data at the fresh export.

## Run it every Monday on your computer

Scheduling happens on YOUR computer: Skilltrail does not run it, and no
online service is involved. The computer must be on (and awake) at that
time; a missed run is simply skipped. Use absolute paths and the virtual
environment's Python, because schedulers start with an almost empty
environment. Check outputs/report.log after the first runs.

macOS and Linux (cron) — crontab -e, then one line (Mondays 07:30):

    30 7 * * 1 cd /path/to/weekly_report && /path/to/weekly_report/.venv/bin/python main.py --data /path/to/export.csv >> outputs/cron.log 2>&1

On macOS, launchd (a .plist in ~/Library/LaunchAgents) can also run a job
that was missed while the Mac was asleep.

Windows (Task Scheduler) — in a terminal:

    schtasks /Create /SC WEEKLY /D MON /ST 07:30 /TN "Weekly report" /TR "C:\path\to\weekly_report\.venv\Scripts\python.exe C:\path\to\weekly_report\main.py --data C:\path\to\export.csv --out C:\path\to\weekly_report\outputs"

The program exits with code 1 and writes "report failed: …" to the log
when the export is missing or empty: check it, rather than trusting that a
report appeared.

## Files

- main.py — command line, logging, the whole run (given)
- weekly/load.py — both export formats, anomalies logged (given)
- weekly/periods.py — the report weeks (to write)
- weekly/kpis.py — weekly totals, ratios from totals, changes (to write)
- weekly/checks.py, weekly/charts.py, weekly/render.py — given
- config.json — shop name, alert threshold, weeks in the chart
- tests/ — hand-made data, both formats end to end
`;

export const WEEKLY_REPORT_TEMPLATE = {
  id: "weekly-report",
  label: "Project 4 — Weekly Report Automation",
  entry: "main.py",
  requires: ["matplotlib"],
  files: {
    "main.py": MAIN,
    "config.json": JSON.stringify({ shop: "Brightleaf FR", alert_change: 0.3, weeks_in_chart: 8 }, null, 1) + "\n",
    "weekly/__init__.py": "",
    "weekly/load.py": LOAD,
    "weekly/periods.py": PERIODS_TODO,
    "weekly/kpis.py": KPIS_TODO,
    "weekly/checks.py": CHECKS,
    "weekly/charts.py": CHARTS,
    "weekly/render.py": RENDER,
    "tests/test_weekly.py": TESTS,
    "requirements.txt": "matplotlib>=3.8\npytest>=8\n",
    "README.md": README,
  },
  dataFiles: { "data/daily-fr.csv": "datasets/timeseries/daily-fr.csv", "data/daily-de.csv": "datasets/timeseries/daily-de.csv" },
  modelFiles: { "weekly/periods.py": PERIODS_MODEL, "weekly/kpis.py": KPIS_MODEL },
  grid: [
    "The report compares the last complete week with the one before — never the current, incomplete week.",
    "Missing days are reported as missing, not counted as zeros; real zeros are kept and pointed out.",
    "Rates and averages come from weekly totals.",
    "The program works on both exports without editing the code (only arguments change).",
    "Errors (missing or empty export) end with exit code 1 and a line in the log; nothing silent.",
    "The HTML report escapes every value and loads nothing from the internet.",
    "The tests use hand-made data and run both formats end to end.",
    "The README explains how to schedule it on your own computer, and its limits (computer on, absolute paths, log).",
  ],
  model: [
    `Brightleaf FR, week of 23 November 2026 vs 16 November: sessions ${pct(T.fr.wow.sessions)}, orders ${pct(T.fr.wow.orders)}, revenue ${pct(T.fr.wow.revenue)}; conversion rate ${(T.fr.wow.conversion_rate * 100).toFixed(2)} points. A quiet week: more traffic, a little more orders, slightly less revenue (smaller baskets). Nothing crosses the ±30% alert. Next: watch the average order value for a second week before acting.`,
    `Brightleaf DE, week of 16 November vs 9 November: sessions ${pct(T.de.wow.sessions)}, orders ${pct(T.de.wow.orders)}, revenue ${pct(T.de.wow.revenue)}. The export repeated one day (skipped, logged) and lacks 17 June: the June week is flagged incomplete in the history.`,
    "Design choices: the report date defaults to the day after the export's last day, so a rerun gives the same report; the scheduler passes nothing else. All rates come from totals. The log is the witness of unattended runs: one line per anomaly, one line per report, an error line and exit code 1 on failure.",
    "Limits: week-over-week ignores seasonality (compare with the same week last year when the history allows); a 30% alert is a convention to adjust per shop; the report says what changed, not why.",
  ],
};
