"""Reference results for Module 4 and Project 3 — standard library only.

Independent of NumPy, pandas and SciPy (which the learners use): quantiles,
the t distribution, the normal distribution and exact binomial sums are
written out here. The proportion tests are also recomputed a third time in
JavaScript by the content tests (academy/stats/num.mjs, the Finance Lab's
library, itself checked against SciPy).

    python3 academy/python/datasets/stats_reference.py academy/python/datasets > academy/python/datasets/stats.expected.json

Conventions (the Finance Lab's):
- quantiles: linear interpolation ("type 7", NumPy's default);
- variance: sample (n − 1) unless "population" is said;
- two-proportion z-test with pooled variance, two-sided;
- interval for a difference of rates: Newcombe's hybrid score (method 10);
- interval for a mean: t with n − 1 degrees of freedom;
- Welch's t-test for a difference of means (unequal variances);
- McNemar's exact test for paired right/wrong outcomes (binomial on the
  discordant pairs, two-sided, doubled one tail, capped at 1).
Cleaning rules for pricing.csv (Project 3): remove QA accounts (user_id
starting "qa-"), then exact duplicate rows, then every row of a user seen in
both variants (contaminated).
"""
import csv, json, math, statistics, sys

DIR = sys.argv[1] if len(sys.argv) > 1 else "academy/python/datasets"


def rows(name):
    with open(f"{DIR}/{name}", newline="", encoding="utf-8") as f:
        return list(csv.DictReader(f))


def quantile(xs, q):
    s = sorted(xs)
    h = (len(s) - 1) * q
    lo = math.floor(h)
    return s[lo] + (h - lo) * (s[min(lo + 1, len(s) - 1)] - s[lo])


def norm_cdf(z):
    return 0.5 * math.erfc(-z / math.sqrt(2))


def norm_ppf(p):
    lo, hi = -40.0, 40.0
    for _ in range(200):
        mid = (lo + hi) / 2
        (lo, hi) = (mid, hi) if norm_cdf(mid) < p else (lo, mid)
    return (lo + hi) / 2


def betacf(a, b, x):
    # Continued fraction for the regularised incomplete beta (Lentz).
    tiny = 1e-300
    c, d = 1.0, 1 - (a + b) * x / (a + 1)
    d = 1 / (d if abs(d) > tiny else tiny)
    h = d
    for m in range(1, 10000):
        for num in (m * (b - m) * x / ((a + 2 * m - 1) * (a + 2 * m)), -(a + m) * (a + b + m) * x / ((a + 2 * m) * (a + 2 * m + 1))):
            d = 1 + num * d
            d = 1 / (d if abs(d) > tiny else tiny)
            c = 1 + num / c
            c = c if abs(c) > tiny else tiny
            h *= d * c
        if abs(d * c - 1) < 1e-15:
            break
    return h


def betainc(a, b, x):
    if x <= 0:
        return 0.0
    if x >= 1:
        return 1.0
    front = math.exp(math.lgamma(a + b) - math.lgamma(a) - math.lgamma(b) + a * math.log(x) + b * math.log(1 - x))
    return front * betacf(a, b, x) / a if x < (a + 1) / (a + b + 2) else 1 - front * betacf(b, a, 1 - x) / b


def t_cdf(t, df):
    x = df / (df + t * t)
    tail = 0.5 * betainc(df / 2, 0.5, x)
    return 1 - tail if t > 0 else tail


def t_ppf(p, df):
    lo, hi = -1000.0, 1000.0
    for _ in range(300):
        mid = (lo + hi) / 2
        (lo, hi) = (mid, hi) if t_cdf(mid, df) < p else (lo, mid)
    return (lo + hi) / 2


def describe(xs):
    n = len(xs)
    m = statistics.fmean(xs)
    s = statistics.stdev(xs)
    t = t_ppf(0.975, n - 1)
    return {
        "n": n, "mean": m, "median": quantile(xs, 0.5), "q1": quantile(xs, 0.25), "q3": quantile(xs, 0.75),
        "var_sample": statistics.variance(xs), "var_population": statistics.pvariance(xs), "sd": s, "se": s / math.sqrt(n),
        "ci95_mean": [m - t * s / math.sqrt(n), m + t * s / math.sqrt(n)], "t_crit": t,
    }


def wilson(k, n, z=None):
    z = z or norm_ppf(0.975)
    p = k / n
    den = 1 + z * z / n
    c = (p + z * z / (2 * n)) / den
    h = z * math.sqrt(p * (1 - p) / n + z * z / (4 * n * n)) / den
    return c - h, c + h


def ab(k1, n1, k2, n2):
    p1, p2 = k1 / n1, k2 / n2
    pool = (k1 + k2) / (n1 + n2)
    se = math.sqrt(pool * (1 - pool) * (1 / n1 + 1 / n2))
    z = (p2 - p1) / se
    l1, u1 = wilson(k1, n1)
    l2, u2 = wilson(k2, n2)
    d = p2 - p1
    low = d - math.sqrt((p2 - l2) ** 2 + (u1 - p1) ** 2)
    high = d + math.sqrt((u2 - p2) ** 2 + (p1 - l1) ** 2)
    return {"k1": k1, "n1": n1, "k2": k2, "n2": n2, "p1": p1, "p2": p2, "abs": d, "rel": p2 / p1 - 1, "z": z, "p": 2 * (1 - norm_cdf(abs(z))), "ci": [low, high]}


def srm(n1, n2):
    e = (n1 + n2) / 2
    chi2 = (n1 - e) ** 2 / e + (n2 - e) ** 2 / e
    return {"n1": n1, "n2": n2, "chi2": chi2, "p": math.erfc(math.sqrt(chi2 / 2))}


def welch(x, y):
    n1, n2 = len(x), len(y)
    m1, m2 = statistics.fmean(x), statistics.fmean(y)
    v1, v2 = statistics.variance(x), statistics.variance(y)
    se = math.sqrt(v1 / n1 + v2 / n2)
    df = (v1 / n1 + v2 / n2) ** 2 / ((v1 / n1) ** 2 / (n1 - 1) + (v2 / n2) ** 2 / (n2 - 1))
    t = (m2 - m1) / se
    tc = t_ppf(0.975, df)
    return {"mean1": m1, "mean2": m2, "diff": m2 - m1, "t": t, "df": df, "p": 2 * (1 - t_cdf(abs(t), df)), "ci": [m2 - m1 - tc * se, m2 - m1 + tc * se]}


def counts(rs):
    g = {}
    for r in rs:
        a = g.setdefault(r["variant"], [0, 0])
        a[0] += 1
        a[1] += int(r["converted"])
    return g


out = {}
# Orders: descriptive statistics, overall and per channel.
orders = rows("orders-2026-q3.csv")
vals = [float(r["order_value"]) for r in orders]
out["orders"] = {"all": describe(vals), "by_channel": {ch: describe([float(r["order_value"]) for r in orders if r["channel"] == ch]) for ch in sorted({r["channel"] for r in orders})}}
out["orders"]["welch_social_vs_email"] = welch([float(r["order_value"]) for r in orders if r["channel"] == "Social"], [float(r["order_value"]) for r in orders if r["channel"] == "Email"])
out["orders"]["new_customer_share"] = sum(int(r["new_customer"]) for r in orders) / len(orders)

# Randomised tests.
for name in ("checkout", "banner"):
    g = counts(rows(f"experiments/{name}.csv"))
    out[name] = {"srm": srm(g["A"][0], g["B"][0]), "test": ab(g["A"][1], g["A"][0], g["B"][1], g["B"][0])}

# Pricing: cleaning, then conversion and revenue per user.
raw = rows("experiments/pricing.csv")
step1 = [r for r in raw if not r["user_id"].startswith("qa-")]
seen, step2 = set(), []
for r in step1:
    k = tuple(r.values())
    if k not in seen:
        seen.add(k)
        step2.append(r)
variants = {}
for r in step2:
    variants.setdefault(r["user_id"], set()).add(r["variant"])
both = {u for u, v in variants.items() if len(v) > 1}
clean = [r for r in step2 if r["user_id"] not in both]
g = counts(clean)
rev = {v: [float(r["revenue"]) for r in clean if r["variant"] == v] for v in "AB"}
out["pricing"] = {
    "rows_in": len(raw), "qa_rows": len(raw) - len(step1), "duplicate_rows": len(step1) - len(step2), "contaminated_users": len(both),
    "contaminated_rows": len(step2) - len(clean), "rows_used": len(clean), "users_unique": len({r["user_id"] for r in clean}) == len(clean),
    "srm": srm(g["A"][0], g["B"][0]), "conversion": ab(g["A"][1], g["A"][0], g["B"][1], g["B"][0]), "revenue_per_user": welch(rev["A"], rev["B"]),
}

# Paired evaluation.
ev = rows("experiments/prompt-eval.csv")
a = [int(r["a_correct"]) for r in ev]
b = [int(r["b_correct"]) for r in ev]
b01 = sum(1 for x, y in zip(a, b) if x == 0 and y == 1)  # A wrong, B right
b10 = sum(1 for x, y in zip(a, b) if x == 1 and y == 0)
nd = b01 + b10
tail = sum(math.comb(nd, i) for i in range(0, min(b01, b10) + 1)) / 2 ** nd
out["prompt_eval"] = {"n": len(ev), "acc_a": sum(a) / len(a), "acc_b": sum(b) / len(b), "a_wrong_b_right": b01, "a_right_b_wrong": b10, "mcnemar_p": min(1.0, 2 * tail),
                      "independent_test_p_wrong_method": ab(sum(a), len(a), sum(b), len(b))["p"]}

# Correlation and simple regression: Search, weekly spend vs conversions
# (clean campaign rows; observational, 26 points from two campaigns).
camp = rows("campaigns-2026-q3.csv")
pts = []
for r in camp:
    try:
        s, c = float(r["spend"]), int(r["conversions"])
    except ValueError:
        continue
    if r["channel"] == "Search" and r["campaign"] != "TOTAL" and s >= 0 and c <= int(r["clicks"]):
        pts.append((s, c))
pts = sorted(set(pts))
xs, ys = [p[0] for p in pts], [p[1] for p in pts]
lr = statistics.linear_regression(xs, ys)
out["search_regression"] = {"n": len(pts), "r": statistics.correlation(xs, ys), "slope": lr.slope, "intercept": lr.intercept, "spend": xs, "conversions": ys}

# Summit's Experimentation Review dossier, recomputed here (aggregates).
DOSSIER = {"E1": (9600, 400000, 10080, 400000), "E2": (48, 1500, 63, 1500), "E4": (2100, 60000, 2400, 60000)}
out["summit"] = {k: ab(*v) for k, v in DOSSIER.items()}
out["summit"]["E3_srm"] = srm(50600, 49400)
out["summit"]["newcombe_paper"] = ab(48, 80, 56, 70)  # Newcombe (1998): 56/70 vs 48/80 → 0.0524 to 0.3339
z_a, z_b = norm_ppf(0.975), norm_ppf(0.8)
p1, p2 = 0.10, 0.12
out["summit"]["sample_size_10_12"] = math.ceil((z_a * math.sqrt(2 * ((p1 + p2) / 2) * (1 - (p1 + p2) / 2)) + z_b * math.sqrt(p1 * (1 - p1) + p2 * (1 - p2))) ** 2 / (p2 - p1) ** 2)
print(json.dumps(out, indent=1))
