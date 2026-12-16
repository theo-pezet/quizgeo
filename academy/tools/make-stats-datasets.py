"""Generates the Module 4 datasets (Statistics with Python) and Project 3's
experiments. Fictional company (Brightleaf Home, as in the Finance Lab's
Experimentation Review). Deterministic: every file has its own documented
seed, so running this again gives the same files.

    python3 academy/tools/make-stats-datasets.py academy/python/datasets

Files:
- orders-2026-q3.csv (seed 4101): one row per order — date, channel, order
  value, new customer. OBSERVATIONAL: channels were not assigned at random.
- experiments/checkout.csv (seed 4201): a randomised test, users split
  50/50, clean. Variant B (one-page checkout) converts a little better.
- experiments/banner.csv (seed 4202): a randomised test with a sample ratio
  mismatch (a redirect lost some control users): planned 50/50, observed
  about 46/54. Its results must not be read.
- experiments/pricing.csv (seed 4203): a price test with data problems —
  duplicated rows, QA accounts ("qa-…"), users seen in both variants — and
  a revenue metric (skewed: many zeros, a few large baskets).
- experiments/prompt-eval.csv (seed 4204): a PAIRED evaluation — two
  versions of a support-assistant prompt answered the same 400 questions;
  each answer is marked right (1) or wrong (0).
"""
import csv, math, os, random, sys
from datetime import date, timedelta

out = sys.argv[1] if len(sys.argv) > 1 else "academy/python/datasets"
os.makedirs(os.path.join(out, "experiments"), exist_ok=True)


def write(path, fields, rows):
    with open(os.path.join(out, path), "w", newline="", encoding="utf-8") as f:
        w = csv.DictWriter(f, fieldnames=fields, lineterminator="\n")
        w.writeheader()
        w.writerows(rows)


# ---------- orders (observational) ----------
rnd = random.Random(4101)
# channel: (orders per week, median basket €, spread sigma, share of new customers)
CH = {"Search": (34, 62, 0.55, 0.45), "Social": (18, 48, 0.65, 0.70), "Email": (22, 71, 0.45, 0.10), "Affiliates": (14, 55, 0.50, 0.55), "Display": (4, 44, 0.70, 0.80)}
rows, n = [], 0
start = date(2026, 7, 6)
for week in range(13):
    for ch, (per_week, med, sigma, new_share) in CH.items():
        for _ in range(max(1, int(rnd.gauss(per_week, per_week ** 0.5)))):
            n += 1
            d = start + timedelta(days=7 * week + rnd.randrange(7))
            value = round(med * math.exp(rnd.gauss(0, sigma)), 2)
            rows.append({"order_id": f"O{n:05d}", "date": d.isoformat(), "channel": ch, "order_value": f"{value:.2f}", "new_customer": int(rnd.random() < new_share)})
rows.sort(key=lambda r: (r["date"], r["order_id"]))
write("orders-2026-q3.csv", ["order_id", "date", "channel", "order_value", "new_customer"], rows)


def basket(r):
    return round(58 * math.exp(r.gauss(0, 0.6)), 2)


# ---------- checkout (clean randomised test) ----------
r = random.Random(4201)
rows = []
for i in range(1, 8001):
    v = "A" if r.random() < 0.5 else "B"
    conv = int(r.random() < (0.040 if v == "A" else 0.047))
    rows.append({"user_id": f"u{i:05d}", "variant": v, "converted": conv, "revenue": f"{basket(r) if conv else 0:.2f}"})
write("experiments/checkout.csv", ["user_id", "variant", "converted", "revenue"], rows)

# ---------- banner (sample ratio mismatch) ----------
r = random.Random(4202)
rows = []
i = 0
while len(rows) < 9000:
    i += 1
    v = "A" if r.random() < 0.5 else "B"
    if v == "A" and r.random() < 0.15:  # the redirect dropped 15% of control users
        continue
    conv = int(r.random() < (0.031 if v == "A" else 0.036))
    rows.append({"user_id": f"b{i:05d}", "variant": v, "converted": conv, "revenue": f"{basket(r) if conv else 0:.2f}"})
write("experiments/banner.csv", ["user_id", "variant", "converted", "revenue"], rows)

# ---------- pricing (data problems, revenue metric) ----------
r = random.Random(4203)
rows = []
for i in range(1, 6001):
    v = "A" if r.random() < 0.5 else "B"
    # B: prices +8% — fewer orders, larger baskets.
    conv = int(r.random() < (0.052 if v == "A" else 0.046))
    rev = round(basket(r) * (1.08 if v == "B" else 1.0), 2) if conv else 0
    rows.append({"user_id": f"p{i:05d}", "variant": v, "converted": conv, "revenue": f"{rev:.2f}"})
for row in r.sample(rows, 60):  # exported twice
    rows.insert(r.randrange(len(rows)), dict(row))
for k in range(1, 26):  # QA accounts used by the team
    v = "A" if k % 2 else "B"
    rows.insert(r.randrange(len(rows)), {"user_id": f"qa-{k:02d}", "variant": v, "converted": 1, "revenue": "1.00"})
for row in r.sample([x for x in rows if x["user_id"].startswith("p")], 30):  # seen in both variants
    other = dict(row, variant="B" if row["variant"] == "A" else "A", converted=0, revenue="0.00")
    rows.insert(r.randrange(len(rows)), other)
write("experiments/pricing.csv", ["user_id", "variant", "converted", "revenue"], rows)

# ---------- prompt evaluation (paired) ----------
r = random.Random(4204)
rows = []
for q in range(1, 401):
    difficulty = r.random()
    a = int(r.random() < 0.95 - 0.5 * difficulty)
    # B is the same prompt plus examples: usually the same answer, sometimes better.
    b = a if r.random() < 0.82 else int(r.random() < 0.99 - 0.45 * difficulty)
    rows.append({"question_id": f"q{q:03d}", "a_correct": a, "b_correct": b})
write("experiments/prompt-eval.csv", ["question_id", "a_correct", "b_correct"], rows)
print("written to", out)
