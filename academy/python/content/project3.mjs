// Project 3 — A/B Test Re-analysis (Forge tranche 5). A multi-file project
// template (Projects page). Four experiments, four different problems:
// - checkout: clean, randomised, but small → inconclusive;
// - banner: sample ratio mismatch → no reading, whatever its p-value;
// - pricing: duplicated rows, QA accounts, users in both variants, and a
//   skewed revenue metric → clean first, then Welch and a bootstrap;
// - prompt-eval: a PAIRED evaluation (two prompts, same questions) → McNemar.
// Figures: datasets/stats_reference.py (standard library), recomputed in
// JavaScript by the content tests. The tests of the project use small
// hand-made data with published or exact answers, so hard-coded figures
// fail. Recommendations: grid and model answer, never scored.

import { STATS_EXPECTED as X } from "../datasets/stats-expected.mjs";

const pt = (x) => (x * 100).toFixed(2);
const eur = (x) => (x < 0 ? "−€" : "€") + Math.abs(Math.round(x)).toLocaleString("en-GB");
const C = X.checkout.test;
const P = X.pricing;
const V = { checkout: { users: 600000, value: 40 }, pricing: { users: 900000 } };

const CONFIG = String.raw`"""Settings of the re-analysis. Every random step uses SEED: rerun with the
same seed, get the same figures."""

SEED = 20261216
ALPHA = 0.05
SRM_THRESHOLD = 0.001  # sample ratio mismatch alert (common convention)
BOOTSTRAP_SAMPLES = 5000

EXPERIMENTS = {
    "checkout": {"file": "data/checkout.csv", "kind": "conversion", "planned_split": 0.5,
                 "users_per_year": 600_000, "value_per_conversion": 40.0, "yearly_cost": 0.0},
    "banner": {"file": "data/banner.csv", "kind": "conversion", "planned_split": 0.5,
               "users_per_year": 900_000, "value_per_conversion": 35.0, "yearly_cost": 0.0},
    "pricing": {"file": "data/pricing.csv", "kind": "revenue", "planned_split": 0.5,
                "users_per_year": 900_000},
    "prompt-eval": {"file": "data/prompt-eval.csv", "kind": "paired"},
}
`;

const LOAD = String.raw`"""Loading and cleaning user-level test data (given).

Rules, applied in this order and counted:
1. remove QA accounts (user_id starting with "qa-");
2. remove exact duplicate rows (an export glitch);
3. remove every row of a user seen in both variants (contaminated: the
   comparison needs each user in one group only).
"""
import pandas as pd


def load_users(path):
    df = pd.read_csv(path, dtype={"user_id": str, "variant": str})
    report = {"rows_in": len(df)}
    qa = df["user_id"].str.startswith("qa-")
    df = df[~qa]
    report["qa_rows"] = int(qa.sum())
    dup = df.duplicated()
    df = df[~dup]
    report["duplicate_rows"] = int(dup.sum())
    variants = df.groupby("user_id")["variant"].nunique()
    both = set(variants[variants > 1].index)
    mixed = df["user_id"].isin(both)
    df = df[~mixed].copy()
    report["contaminated_users"] = len(both)
    report["contaminated_rows"] = int(mixed.sum())
    report["rows_used"] = len(df)
    df["converted"] = df["converted"].astype(int)
    df["revenue"] = df["revenue"].astype(float)
    return df, report
`;

const STATS_TODO = String.raw`"""Statistical methods. Write each function; tests/test_stats.py checks them
on small examples with known answers."""
import math

import numpy as np
from scipy import stats


def ab_test(k1, n1, k2, n2):
    """Pooled two-proportion z-test and Newcombe interval for p2 − p1.
    Counts must be whole numbers (n >= 1, 0 <= k <= n), else raise ValueError.
    Returns {"p1", "p2", "abs", "rel", "z", "p", "ci": (low, high)}.
    rel is None when p1 is 0; z and p are None when the pooled variance is zero."""
    raise NotImplementedError


def srm_p(n1, n2, planned=0.5):
    """Chi-square p-value of the split against the planned share of group 1."""
    raise NotImplementedError


def mcnemar(a, b):
    """Exact McNemar test for paired 0/1 outcomes.
    Returns {"acc_a", "acc_b", "a_wrong_b_right", "a_right_b_wrong", "p"}."""
    raise NotImplementedError


def welch(x, y):
    """Welch's t-test for mean(y) − mean(x). Returns {"diff", "t", "df", "p", "ci"}."""
    raise NotImplementedError


def bootstrap_diff_means(x, y, n_boot, seed, conf=0.95):
    """Percentile bootstrap interval for mean(y) − mean(x), resampling each
    group with replacement, with numpy.random.default_rng(seed).
    Returns (diff, low, high)."""
    raise NotImplementedError
`;

const STATS_MODEL = String.raw`"""Statistical methods (model version)."""
import math

import numpy as np
from scipy import stats


def _wilson(k, n):
    ci = stats.binomtest(int(k), int(n)).proportion_ci(confidence_level=0.95, method="wilson")
    return ci.low, ci.high


def ab_test(k1, n1, k2, n2):
    for x in (k1, n1, k2, n2):
        if not isinstance(x, int) or isinstance(x, bool):
            raise ValueError("counts must be whole numbers")
    if n1 < 1 or n2 < 1:
        raise ValueError("sample sizes must be at least 1")
    if not (0 <= k1 <= n1 and 0 <= k2 <= n2):
        raise ValueError("successes must be between 0 and the sample size")
    p1, p2 = k1 / n1, k2 / n2
    pooled = (k1 + k2) / (n1 + n2)
    d = p2 - p1
    se = math.sqrt(pooled * (1 - pooled) * (1 / n1 + 1 / n2))
    if se == 0:
        z, p = None, None
    else:
        z = d / se
        p = float(2 * stats.norm.sf(abs(z)))
    rel = None if p1 == 0 else p2 / p1 - 1
    l1, u1 = _wilson(k1, n1)
    l2, u2 = _wilson(k2, n2)
    ci = (d - math.sqrt((p2 - l2) ** 2 + (u1 - p1) ** 2), d + math.sqrt((u2 - p2) ** 2 + (p1 - l1) ** 2))
    return {"p1": p1, "p2": p2, "abs": d, "rel": rel, "z": z, "p": p, "ci": ci}


def srm_p(n1, n2, planned=0.5):
    total = n1 + n2
    return float(stats.chisquare([n1, n2], f_exp=[total * planned, total * (1 - planned)]).pvalue)


def mcnemar(a, b):
    a, b = list(a), list(b)
    b01 = sum(1 for x, y in zip(a, b) if x == 0 and y == 1)
    b10 = sum(1 for x, y in zip(a, b) if x == 1 and y == 0)
    p = stats.binomtest(min(b01, b10), b01 + b10, 0.5).pvalue if b01 + b10 else 1.0
    return {"acc_a": sum(a) / len(a), "acc_b": sum(b) / len(b), "a_wrong_b_right": b01, "a_right_b_wrong": b10, "p": float(p)}


def welch(x, y):
    r = stats.ttest_ind(y, x, equal_var=False)
    ci = r.confidence_interval(confidence_level=0.95)
    return {"diff": float(np.mean(y) - np.mean(x)), "t": float(r.statistic), "df": float(r.df), "p": float(r.pvalue), "ci": (float(ci.low), float(ci.high))}


def bootstrap_diff_means(x, y, n_boot, seed, conf=0.95):
    x, y = np.asarray(x, dtype=float), np.asarray(y, dtype=float)
    rng = np.random.default_rng(seed)
    mx = x[rng.integers(0, x.size, size=(n_boot, x.size))].mean(axis=1)
    my = y[rng.integers(0, y.size, size=(n_boot, y.size))].mean(axis=1)
    alpha = (1 - conf) / 2
    low, high = np.quantile(my - mx, [alpha, 1 - alpha])
    return float(y.mean() - x.mean()), float(low), float(high)
`;

const VALUE_TODO = String.raw`"""Economic value of an effect (to write)."""


def yearly_value(lift, users_per_year, value_per_unit, yearly_cost=0.0):
    """Net yearly value of a lift: lift (a difference of rates, or of euros
    per user) × users per year × value per unit − yearly cost."""
    raise NotImplementedError


def value_range(ci, users_per_year, value_per_unit, yearly_cost=0.0):
    """(low, high) yearly value at the bounds of the interval ci."""
    raise NotImplementedError
`;

const VALUE_MODEL = String.raw`"""Economic value of an effect (model version)."""


def yearly_value(lift, users_per_year, value_per_unit, yearly_cost=0.0):
    return lift * users_per_year * value_per_unit - yearly_cost


def value_range(ci, users_per_year, value_per_unit, yearly_cost=0.0):
    return tuple(yearly_value(b, users_per_year, value_per_unit, yearly_cost) for b in ci)
`;

const CHARTS = String.raw`"""Chart: each experiment's effect with its interval, zero visible (given)."""
import os

import matplotlib

matplotlib.use("Agg")
import matplotlib.pyplot as plt


def effects_chart(rows, path="outputs/effects.png"):
    """rows: [(label, effect, low, high, unit)] — drawn in percentage points
    for rates and in euros for revenue, on separate small panels."""
    fig, axes = plt.subplots(len(rows), 1, figsize=(6, 1.4 * len(rows) + 0.6))
    axes = [axes] if len(rows) == 1 else list(axes)
    for ax, (label, eff, low, high, unit) in zip(axes, rows):
        ax.errorbar([eff], [0], xerr=[[eff - low], [high - eff]], fmt="o", capsize=4)
        ax.axvline(0, color="grey", linewidth=1)
        ax.set_yticks([])
        ax.set_title(f"{label} ({unit})", fontsize=9, loc="left")
    fig.suptitle("Effects with 95% intervals")
    fig.tight_layout()
    os.makedirs(os.path.dirname(path), exist_ok=True)
    fig.savefig(path, dpi=110)
    return fig
`;

const MAIN = String.raw`"""A/B Test Re-analysis — reproduces every figure from the raw data.

Run from the project folder: python main.py   (outputs/ is written)
"""
import os

import pandas as pd

from abtest.charts import effects_chart
from abtest.load import load_users
from abtest.stats import ab_test, bootstrap_diff_means, mcnemar, srm_p, welch
from abtest.value import value_range
from config import ALPHA, BOOTSTRAP_SAMPLES, EXPERIMENTS, SEED, SRM_THRESHOLD


def conversion(name, cfg, lines, chart):
    df, report = load_users(cfg["file"])
    g = df.groupby("variant")["converted"].agg(["size", "sum"])
    n1, n2, k1, k2 = int(g.loc["A", "size"]), int(g.loc["B", "size"]), int(g.loc["A", "sum"]), int(g.loc["B", "sum"])
    p_srm = srm_p(n1, n2, cfg["planned_split"])
    lines.append(f"## {name}\n\nRows: {report}. Split A/B: {n1} / {n2}, SRM p = {p_srm:.3g}.")
    if p_srm < SRM_THRESHOLD:
        lines.append("**Sample ratio mismatch: no reading.** Find the cause, fix it, rerun the test.\n")
        return
    r = ab_test(k1, n1, k2, n2)
    lo, hi = value_range(r["ci"], cfg["users_per_year"], cfg["value_per_conversion"], cfg["yearly_cost"])
    rel_text = "relative lift undefined (control rate 0)" if r["rel"] is None else f"{r['rel']:+.1%}"
    p_text = "not applicable (zero pooled variance)" if r["p"] is None else f"{r['p']:.3g}"
    lines.append(f"A {r['p1']:.2%} → B {r['p2']:.2%}: {100 * r['abs']:+.2f} points ({rel_text}), 95% CI [{100 * r['ci'][0]:+.2f}, {100 * r['ci'][1]:+.2f}] points, p = {p_text}. Yearly value at the interval's bounds: {lo:,.0f} € to {hi:,.0f} €.\n")
    chart.append((name, 100 * r["abs"], 100 * r["ci"][0], 100 * r["ci"][1], "points"))


def revenue(name, cfg, lines, chart):
    df, report = load_users(cfg["file"])
    x = df.loc[df["variant"] == "A", "revenue"].to_numpy()
    y = df.loc[df["variant"] == "B", "revenue"].to_numpy()
    p_srm = srm_p(len(x), len(y), cfg["planned_split"])
    w = welch(x, y)
    b = bootstrap_diff_means(x, y, BOOTSTRAP_SAMPLES, SEED)
    lines.append(f"## {name}\n\nRows: {report}. Split A/B: {len(x)} / {len(y)}, SRM p = {p_srm:.3g}.")
    lines.append(f"Revenue per user: A {x.mean():.3f} € → B {y.mean():.3f} € ({w['diff']:+.3f} €). Welch 95% CI [{w['ci'][0]:+.3f}, {w['ci'][1]:+.3f}], p = {w['p']:.3g}. Bootstrap (seed {SEED}, {BOOTSTRAP_SAMPLES} resamples) [{b[1]:+.3f}, {b[2]:+.3f}].\n")
    chart.append((name, w["diff"], w["ci"][0], w["ci"][1], "€ per user"))


def paired(name, cfg, lines, chart):
    ev = pd.read_csv(cfg["file"])
    m = mcnemar(ev["a_correct"], ev["b_correct"])
    lines.append(f"## {name} (paired)\n\nAccuracy A {m['acc_a']:.1%}, B {m['acc_b']:.1%}; disagreements: A wrong & B right {m['a_wrong_b_right']}, A right & B wrong {m['a_right_b_wrong']}; McNemar exact p = {m['p']:.3g}.\n")


def main():
    lines, chart = ["# A/B test re-analysis\n", f"Seed: {SEED}. α = {ALPHA}. SRM alert below p = {SRM_THRESHOLD}.\n"], []
    for name, cfg in EXPERIMENTS.items():
        {"conversion": conversion, "revenue": revenue, "paired": paired}[cfg["kind"]](name, cfg, lines, chart)
    text = "\n".join(lines)
    print(text)
    os.makedirs("outputs", exist_ok=True)
    with open("outputs/analysis.md", "w", encoding="utf-8") as f:
        f.write(text + "\n")
    if chart:
        effects_chart(chart)


if __name__ == "__main__":
    main()
`;

const TESTS = String.raw`"""Tests on small examples with known answers (not the project's data):
a program that prints the expected figures without computing them fails.
Plain functions and assert: they run with pytest on your computer
(python -m pytest) and with the workspace's small test runner."""
import math
import os
import tempfile

import pandas as pd

from abtest.load import load_users
from abtest.stats import ab_test, bootstrap_diff_means, mcnemar, srm_p, welch
from abtest.value import value_range, yearly_value


def close(a, b, rel=1e-9):
    return math.isclose(a, b, rel_tol=rel, abs_tol=1e-12)


def test_newcombe_published_example():
    # Newcombe (1998), method 10: 56/70 vs 48/80 → 0.0524 to 0.3339.
    r = ab_test(48, 80, 56, 70)
    assert round(r["ci"][0], 4) == 0.0524 and round(r["ci"][1], 4) == 0.3339
    assert close(r["abs"], 0.2) and close(r["rel"], 1 / 3)


def test_pooled_z():
    # 50/1000 vs 70/1000: pooled rate 6%, z = 0.02 / sqrt(0.06 × 0.94 × 0.002).
    r = ab_test(50, 1000, 70, 1000)
    assert close(r["z"], 0.02 / math.sqrt(0.06 * 0.94 * 0.002))
    assert close(r["p"], math.erfc(abs(r["z"]) / math.sqrt(2)), rel=1e-7)


def test_srm():
    assert close(srm_p(5000, 5000), 1.0)
    assert srm_p(5300, 4700) < 0.001
    assert close(srm_p(3000, 7000, planned=0.3), 1.0)


def test_mcnemar_exact():
    a = [0] * 10 + [1] * 2 + [1] * 30
    b = [1] * 10 + [0] * 2 + [1] * 30
    m = mcnemar(a, b)
    assert (m["a_wrong_b_right"], m["a_right_b_wrong"]) == (10, 2)
    assert close(m["p"], 2 * (1 + 12 + 66) / 4096)  # exact binomial, n = 12


def test_welch_direction():
    x, y = [1.0, 2.0, 3.0, 4.0], [2.0, 4.0, 6.0, 8.0, 10.0]
    w = welch(x, y)
    assert close(w["diff"], 3.5)
    assert w["ci"][0] < 3.5 < w["ci"][1]
    assert close(welch(y, x)["t"], -w["t"])


def test_bootstrap_is_reproducible():
    x, y = [0, 0, 0, 10, 0, 0, 25, 0], [0, 12, 0, 0, 30, 0, 0, 0, 8]
    a, b = bootstrap_diff_means(x, y, 2000, seed=7), bootstrap_diff_means(x, y, 2000, seed=7)
    assert a == b
    assert close(a[0], sum(y) / len(y) - sum(x) / len(x))
    assert a[1] < a[0] < a[2]


def test_value():
    assert close(yearly_value(0.002, 500_000, 40, 10_000), 30_000)
    low, high = value_range((-0.001, 0.003), 100_000, 50)
    assert close(low, -5_000) and close(high, 15_000)


def _rejects(*args):
    try:
        ab_test(*args)
    except ValueError:
        return True
    except Exception:
        return False
    return False


def test_ab_test_undefined_cases():
    """Zero baseline, all-zero and all-converted samples return None for undefined results, not 0."""
    a = ab_test(0, 100, 0, 120)
    assert a["abs"] == 0 and a["rel"] is None and a["z"] is None and a["p"] is None
    assert math.isfinite(a["ci"][0]) and math.isfinite(a["ci"][1]) and a["ci"][0] < 0 < a["ci"][1]
    b = ab_test(100, 100, 120, 120)
    assert b["abs"] == 0 and b["rel"] == 0 and b["z"] is None and b["p"] is None
    assert math.isfinite(b["ci"][0]) and math.isfinite(b["ci"][1]) and b["ci"][0] < 0 < b["ci"][1]
    c = ab_test(0, 100, 10, 100)
    assert c["rel"] is None and close(c["abs"], 0.1) and math.isfinite(c["z"]) and c["p"] < 0.05
    assert math.isfinite(c["ci"][0]) and math.isfinite(c["ci"][1]) and c["ci"][0] <= c["abs"] <= c["ci"][1]
    d = ab_test(0, 100, 100, 100)
    assert d["rel"] is None and close(d["abs"], 1.0) and math.isfinite(d["z"]) and d["p"] < 0.05
    assert math.isfinite(d["ci"][0]) and math.isfinite(d["ci"][1]) and d["ci"][0] <= d["abs"] <= d["ci"][1]
    e = ab_test(100, 100, 0, 100)
    assert close(e["rel"], -1.0) and close(e["abs"], -1.0) and math.isfinite(e["z"]) and e["p"] < 0.05
    assert math.isfinite(e["ci"][0]) and math.isfinite(e["ci"][1]) and e["ci"][0] <= e["abs"] <= e["ci"][1]


def test_ab_test_invalid_samples():
    """Non-integer, out-of-range, negative, zero-denominator and non-finite inputs raise ValueError."""
    bad = [(0, 0, 0, 10), (1, -10, 1, 10), (-1, 10, 1, 10), (11, 10, 1, 10), (1, 10, 12, 10), (1.5, 10, 1, 10), (1, 10, 2, 10.0), (True, 10, 1, 10), (float("nan"), 10, 1, 10), (1, 10, float("inf"), 10)]
    assert all(_rejects(*args) for args in bad), [args for args in bad if not _rejects(*args)]


def test_cleaning_rules():
    rows = [
        ("u1", "A", 0, 0), ("u2", "B", 1, 50), ("u2", "B", 1, 50),  # duplicate row
        ("qa-1", "A", 1, 1), ("u3", "A", 0, 0), ("u3", "B", 1, 20),  # QA, contaminated
        ("u4", "B", 0, 0),
    ]
    path = os.path.join(tempfile.mkdtemp(), "t.csv")
    pd.DataFrame(rows, columns=["user_id", "variant", "converted", "revenue"]).to_csv(path, index=False)
    df, report = load_users(path)
    assert report == {"rows_in": 7, "qa_rows": 1, "duplicate_rows": 1, "contaminated_users": 1, "contaminated_rows": 2, "rows_used": 3}
    assert sorted(df["user_id"]) == ["u1", "u2", "u4"]
`;

export const AB_REANALYSIS_TEMPLATE = {
  id: "ab-reanalysis",
  label: "Project 3 — A/B Test Re-analysis",
  entry: "main.py",
  requires: ["pandas", "numpy", "scipy", "matplotlib"],
  files: {
    "main.py": MAIN,
    "config.py": CONFIG,
    "abtest/__init__.py": "",
    "abtest/load.py": LOAD,
    "abtest/stats.py": STATS_TODO,
    "abtest/value.py": VALUE_TODO,
    "abtest/charts.py": CHARTS,
    "tests/test_stats.py": TESTS,
    "requirements.txt": "pandas>=2.2\nnumpy>=1.26\nscipy>=1.11\nmatplotlib>=3.8\npytest>=8\n",
    "RECOMMENDATION.md": "# Re-analysis — recommendation\n\nFor each experiment: what the data allow you to say, the effect with its interval, the money at stake, and your decision (ship, stop, rerun, fix the measurement). End with what you would change in how the team runs tests.\n\n## checkout\n\n## banner\n\n## pricing\n\n## prompt-eval\n\n## How the team should test\n",
    "README.md": "# A/B Test Re-analysis\n\nA Skilltrail project (Python Workspace, Module 4).\n\nFour experiments of a fictional shop (Brightleaf Home), each with a different problem. Re-analyse them from the raw data, then write `RECOMMENDATION.md`.\n\n## Run it on your computer\n\n```\npython -m venv .venv\nsource .venv/bin/activate      # Windows: .venv\\Scripts\\activate\npip install -r requirements.txt\npython main.py                 # writes outputs/analysis.md and outputs/effects.png\npython -m pytest               # runs tests/\n```\n\nPython 3.10 or later.\n\n## Reproducibility\n\n- `config.py` holds the seed used by every random step (`SEED = 20261216`), the SRM threshold and the value assumptions.\n- The data were generated by `academy/tools/make-stats-datasets.py` with fixed seeds (checkout 4201, banner 4202, pricing 4203, prompt-eval 4204): rerunning it gives the same files.\n- With the same seed and the same library versions, `python main.py` prints the same figures.\n\n## What to write\n\n`abtest/stats.py` (tests, intervals, McNemar, bootstrap) and `abtest/value.py` (money). `load.py`, `charts.py` and `main.py` are given.\n",
  },
  dataFiles: {
    "data/checkout.csv": "datasets/experiments/checkout.csv",
    "data/banner.csv": "datasets/experiments/banner.csv",
    "data/pricing.csv": "datasets/experiments/pricing.csv",
    "data/prompt-eval.csv": "datasets/experiments/prompt-eval.csv",
  },
  // The model versions of the two files to write (used by CI to run the
  // project end to end; shown to the learner only as part of the model answer).
  modelFiles: { "abtest/stats.py": STATS_MODEL, "abtest/value.py": VALUE_MODEL },
  grid: [
    "Every experiment is checked before it is read: split (SRM), duplicates, QA accounts, users in both groups — with counts.",
    "The banner test is not read, whatever its p-value, and the report says why.",
    "Effects are given absolute and relative, each with an interval — not a p-value alone.",
    "The method follows the design: independent groups for user tests, a paired method for the prompt evaluation; a revenue metric is not tested as a rate.",
    "Each decision weighs the interval in money (both bounds), not only significance.",
    "“Not significant” is never written as “no effect”; an inconclusive test gets a next step (duration, sample size).",
    "The analysis is reproducible: seed in config, `python main.py` gives the same figures, tests pass on hand-made data.",
    "The recommendation says what the data cannot show (one period, the evaluation set, novelty effects).",
  ],
  model: [
    `checkout — clean and randomised (split p = ${X.checkout.srm.p.toFixed(2)}). Conversion ${pt(C.p1)}% → ${pt(C.p2)}%: ${pt(C.abs)} points (${(C.rel * 100).toFixed(1)}%), 95% interval ${pt(C.ci[0])} to ${pt(C.ci[1])} points, p = ${C.p.toFixed(2)}. Inconclusive: the data fit a small loss as well as a gain worth about ${eur(C.ci[1] * V.checkout.users * V.checkout.value)} a year (600,000 users, €40 per conversion); the lower bound is ${eur(C.ci[0] * V.checkout.users * V.checkout.value)}. Detecting +0.5 point with 80% power needs about 27,000 users per group — over three times this test. Decision: keep running or rerun at that size if the change costs little to keep; do not claim a win.`,
    `banner — the split is ${X.banner.test.n1} vs ${X.banner.test.n2} for a planned 50/50 (SRM p ≈ ${X.banner.srm.p.toExponential(1)}). The conversion p-value (${X.banner.test.p.toFixed(3)}) is meaningless: users were lost unevenly (a redirect), so the groups are not comparable. Decision: no reading; find the cause, fix it, rerun.`,
    `pricing — after removing ${P.qa_rows} QA rows, ${P.duplicate_rows} duplicated rows and ${P.contaminated_users} users seen in both variants (${P.contaminated_rows} rows), ${P.rows_used} users remain, split as planned. Conversion is unchanged within noise (${pt(P.conversion.p1)}% vs ${pt(P.conversion.p2)}%). Revenue per user ${P.revenue_per_user.mean1.toFixed(2)} € → ${P.revenue_per_user.mean2.toFixed(2)} € (+${P.revenue_per_user.diff.toFixed(2)} €), Welch 95% interval ${P.revenue_per_user.ci[0].toFixed(2)} to +${P.revenue_per_user.ci[1].toFixed(2)} € per user (p = ${P.revenue_per_user.p.toFixed(2)}); the seeded bootstrap agrees. On 900,000 users a year that spans about ${eur(P.revenue_per_user.ci[0] * V.pricing.users)} to +${eur(P.revenue_per_user.ci[1] * V.pricing.users)}. Decision: no evidence that the +8% price raises revenue; if the team wants to know, plan a longer test powered on revenue per user (a skewed metric: many zeros, a few large baskets), and watch repeat purchases, which this test cannot see.`,
    `prompt-eval — paired: the same 400 questions. Accuracy ${(X.prompt_eval.acc_a * 100).toFixed(1)}% → ${(X.prompt_eval.acc_b * 100).toFixed(1)}%; B fixes ${X.prompt_eval.a_wrong_b_right} answers and breaks ${X.prompt_eval.a_right_b_wrong} (McNemar exact p = ${X.prompt_eval.mcnemar_p.toFixed(3)}). Treated as independent groups, p would be ${X.prompt_eval.independent_test_p_wrong_method.toFixed(2)} — the wrong method hides a real difference. Decision: adopt B if its extra length (cost, latency) is acceptable, after checking the 6 regressions and that the 400 questions represent real traffic; then confirm with a user-level test.`,
    "How the team should test: write the plan before the test (metric, minimum worthwhile effect, sample size, duration); check the split automatically; clean QA traffic at the source; report intervals and money, not only p-values; keep paired evaluations for model changes and user-randomised tests for product decisions.",
  ],
};
