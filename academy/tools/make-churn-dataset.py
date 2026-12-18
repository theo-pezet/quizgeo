"""Generates the Project 7 dataset (Churn Model from Scratch).

Fictional company: Brightleaf Subscriptions (a small subscription shop).
Deterministic: seed 7101; running this again produces the same CSV bytes.

    python3 academy/tools/make-churn-dataset.py academy/python/datasets/churn

File: churn-2026.csv (seed 7101), 1,000 synthetic customers, one row each:
- customer_id: C-0001 ... C-1000 (identifier, never a model feature)
- tenure_months: months since signup, integer 1..72
- monthly_spend: plan price in euros, 15.00..120.00, two decimals
- support_tickets: support tickets opened in the last 6 months, integer 0..7
- late_payments: late payments in the last 12 months, integer 0..4
- sessions_30d: product sessions in the last 30 days, integer 0..50
- discount_pct: current discount percentage, one of 0, 5, 10, 15, 20, 30
- auto_renew: 1 if auto-renew is enabled, else 0
- churned: target, 1 if the customer cancelled during the period, else 0

The churn label is drawn from a logistic synthetic risk score (intercept 0.6):
    0.6 + 0.55*late_payments + 0.25*support_tickets - 0.04*tenure_months
        - 0.035*sessions_30d - 0.9*auto_renew - 0.015*discount_pct
These are generator parameters for synthetic data, not causal effects or
recommendations about real customers. Deliberately imbalanced (277/1000 =
27.7% churn): accuracy alone is misleading; the majority baseline and
confusion metrics matter. No missing values, no duplicate customer ids and no
real data.
"""
import csv
import math
import os
import random
import sys

out = sys.argv[1] if len(sys.argv) > 1 else "academy/python/datasets/churn"
os.makedirs(out, exist_ok=True)
SEED = 7101
N = 1000
DISCOUNTS = [0, 5, 10, 15, 20, 30]


def sigmoid(z):
    return 1.0 / (1.0 + math.exp(-z))


rng = random.Random(SEED)
rows = []
positives = 0
for i in range(1, N + 1):
    tenure = rng.randint(1, 72)
    spend = round(rng.uniform(15.0, 120.0), 2)
    tickets = rng.randint(0, 7)
    late = rng.choices([0, 1, 2, 3, 4], weights=[55, 25, 12, 6, 2], k=1)[0]
    sessions = rng.randint(0, 50)
    discount = rng.choice(DISCOUNTS)
    auto = 1 if rng.random() < 0.55 else 0
    logit = 0.6 + 0.55 * late + 0.25 * tickets - 0.04 * tenure - 0.035 * sessions - 0.9 * auto - 0.015 * discount
    churned = 1 if rng.random() < sigmoid(logit) else 0
    positives += churned
    rows.append({
        "customer_id": f"C-{i:04d}",
        "tenure_months": tenure,
        "monthly_spend": f"{spend:.2f}",
        "support_tickets": tickets,
        "late_payments": late,
        "sessions_30d": sessions,
        "discount_pct": discount,
        "auto_renew": auto,
        "churned": churned,
    })

fields = ["customer_id", "tenure_months", "monthly_spend", "support_tickets", "late_payments", "sessions_30d", "discount_pct", "auto_renew", "churned"]
path = os.path.join(out, "churn-2026.csv")
with open(path, "w", newline="", encoding="utf-8") as f:
    writer = csv.DictWriter(f, fieldnames=fields, lineterminator="\n")
    writer.writeheader()
    writer.writerows(rows)
print(f"{N} rows, {positives} churned ({positives / N:.1%}), seed {SEED} -> {path}")
