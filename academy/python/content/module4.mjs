// Module 4 — Statistics with Python (Forge tranche 5).
//
// Reproduce the Finance Lab's results (chapters 6 Applied Statistics and 7
// Marketing Experimentation) in Python, then go further on data the
// spreadsheet could not hold. The theory stays in the Finance Lab lessons;
// each activity links to them (`summit`).
//
// Data: orders-2026-q3.csv (observational: channels were NOT assigned at
// random) and experiments/*.csv (randomised tests, and one paired
// evaluation). Expected figures: datasets/stats_reference.py (standard
// library only) and, for proportions, the Finance Lab's stats/num.mjs —
// both independent of the SciPy code the learner writes.

import { STATS_EXPECTED as X } from "../datasets/stats-expected.mjs";

const PY = (x) => JSON.stringify(x).replace(/null/g, "None").replace(/true/g, "True").replace(/false/g, "False");
const ORDERS = { "orders.csv": "datasets/orders-2026-q3.csv" };
const EXPS = { "checkout.csv": "datasets/experiments/checkout.csv", "banner.csv": "datasets/experiments/banner.csv" };

// Standard-library oracle used inside the tests (no NumPy, no SciPy).
const ORACLE = String.raw`
import math as _m, statistics as _st, random as _random

def _q(xs, q):
    s = sorted(xs); h = (len(s) - 1) * q; lo = _m.floor(h)
    return s[lo] + (h - lo) * (s[min(lo + 1, len(s) - 1)] - s[lo])

def _betacf(a, b, x):
    tiny = 1e-300; c, d = 1.0, 1 - (a + b) * x / (a + 1); d = 1 / (d if abs(d) > tiny else tiny); h = d
    for m in range(1, 10000):
        for num in (m * (b - m) * x / ((a + 2 * m - 1) * (a + 2 * m)), -(a + m) * (a + b + m) * x / ((a + 2 * m) * (a + 2 * m + 1))):
            d = 1 + num * d; d = 1 / (d if abs(d) > tiny else tiny); c = 1 + num / c; c = c if abs(c) > tiny else tiny; h *= d * c
        if abs(d * c - 1) < 1e-15: break
    return h

def _t_cdf(t, df):
    x = df / (df + t * t); a, b = df / 2, 0.5
    front = _m.exp(_m.lgamma(a + b) - _m.lgamma(a) - _m.lgamma(b) + a * _m.log(x) + b * _m.log(1 - x)) if 0 < x < 1 else 0.0
    ib = front * _betacf(a, b, x) / a if x < (a + 1) / (a + b + 2) else 1 - front * _betacf(b, a, 1 - x) / b
    return 1 - 0.5 * ib if t > 0 else 0.5 * ib

def _t_ppf(p, df):
    lo, hi = -1000.0, 1000.0
    for _ in range(200):
        mid = (lo + hi) / 2; (lo, hi) = (mid, hi) if _t_cdf(mid, df) < p else (lo, mid)
    return (lo + hi) / 2

_N = _st.NormalDist()

def _wilson(k, n):
    z = _N.inv_cdf(0.975); p = k / n; den = 1 + z * z / n; c = (p + z * z / (2 * n)) / den
    h = z * _m.sqrt(p * (1 - p) / n + z * z / (4 * n * n)) / den
    return c - h, c + h

def _ab(k1, n1, k2, n2):
    p1, p2 = k1 / n1, k2 / n2; pool = (k1 + k2) / (n1 + n2); d = p2 - p1
    se = _m.sqrt(pool * (1 - pool) * (1 / n1 + 1 / n2))
    rel = None if p1 == 0 else p2 / p1 - 1
    if se == 0:
        z, p = None, None
    else:
        z = d / se; p = 2 * (1 - _N.cdf(abs(z)))
    l1, u1 = _wilson(k1, n1); l2, u2 = _wilson(k2, n2)
    return {"abs": d, "rel": rel, "z": z, "p": p, "ci": (d - _m.sqrt((p2 - l2) ** 2 + (u1 - p1) ** 2), d + _m.sqrt((u2 - p2) ** 2 + (p1 - l1) ** 2))}

def _close(a, b, rel=1e-6, abs_=1e-9):
    return abs(a - b) <= max(abs_, rel * abs(b))

def _values(path, channel=None):
    import csv
    return [float(r["order_value"]) for r in csv.DictReader(open(path, newline="", encoding="utf-8")) if channel in (None, r["channel"])]
`;

export const MODULE4 = {
  id: "statistics",
  title: "Statistics with Python",
  summary: "Redo the Finance Lab's statistics and A/B tests in Python — then go further: thousands of rows, bootstrap, paired comparisons, regression.",
  recap: "In the Finance Lab: Applied Statistics (chapter 6) and Marketing Experimentation (chapter 7) — the meaning, the conditions, the pitfalls. Here: the same results with NumPy, pandas, SciPy and matplotlib, loaded the first time code imports them (SciPy adds about 14 MB).",
  requires: ["numpy", "pandas", "scipy", "matplotlib"],
  exercises: [
    {
      id: "py4.describe",
      version: 1,
      kind: "function",
      requires: ["numpy", "pandas"],
      timeoutMs: 30000,
      title: "Describe order values with NumPy",
      mobile: ["py-11"],
      summit: ["stat.centre", "stat.quantiles", "stat.spread", "stat.sample"],
      concepts: ["descriptive-statistics-in-python", "numpy-arrays"],
      goal: "Mean, median, quartiles, sample and population variance, standard deviation — with the Finance Lab's conventions.",
      instructions: [
        "/data/orders.csv has one row per order of the quarter (order_value in €). Write describe(values) for a list or array of numbers, returning a dictionary with n, mean, median, q1, q3, var_sample, var_population and sd (the sample standard deviation).",
        "Conventions, as in the Finance Lab: quartiles by linear interpolation (NumPy's default), sample variance divided by n − 1 (ddof=1). Watch out: np.var and np.std divide by n unless you say otherwise.",
        "Print describe() for every channel. Where are mean and median far apart, and why?",
      ],
      starter: `import numpy as np
import pandas as pd


def describe(values):
    x = np.asarray(values, dtype=float)
    ...


orders = pd.read_csv("/data/orders.csv")
for channel, group in orders.groupby("channel"):
    print(channel, describe(group["order_value"]))
`,
      solution: `import numpy as np
import pandas as pd


def describe(values):
    x = np.asarray(values, dtype=float)
    return {
        "n": int(x.size),
        "mean": float(x.mean()),
        "median": float(np.median(x)),
        "q1": float(np.quantile(x, 0.25)),
        "q3": float(np.quantile(x, 0.75)),
        "var_sample": float(x.var(ddof=1)),
        "var_population": float(x.var(ddof=0)),
        "sd": float(x.std(ddof=1)),
    }


orders = pd.read_csv("/data/orders.csv")
for channel, group in orders.groupby("channel"):
    print(channel, describe(group["order_value"]))
`,
      dataFiles: ORDERS,
      tests: `${ORACLE}
EXPECTED = ${PY(Object.fromEntries(Object.entries(X.orders.by_channel).map(([k, v]) => [k, { n: v.n, mean: v.mean, median: v.median, q1: v.q1, q3: v.q3, var_sample: v.var_sample, var_population: v.var_population, sd: v.sd }])))}

def _check(got, exp):
    bad = [k for k in exp if k not in got or not _close(float(got[k]), exp[k])]
    assert not bad, f"different from the reference for {bad}: " + ", ".join(f"{k}={got.get(k)!r} (expected {exp[k]:.6g})" for k in bad[:3])

def test_centre_and_quartiles():
    """Mean, median and quartiles of each channel match the reference (linear interpolation)."""
    for ch, exp in EXPECTED.items():
        got = describe(_values("/data/orders.csv", ch))
        _check(got, {k: exp[k] for k in ("n", "mean", "median", "q1", "q3")})

def test_sample_and_population_variance():
    """var_sample divides by n − 1, var_population by n, sd is the sample standard deviation."""
    for ch, exp in EXPECTED.items():
        got = describe(_values("/data/orders.csv", ch))
        _check(got, {k: exp[k] for k in ("var_sample", "var_population", "sd")})

def test_new_sample():
    """A random sample of orders (different at every test run), checked with the standard library."""
    xs = _random.Random(SEED).sample(_values("/data/orders.csv"), 37)
    got = describe(xs)
    _check(got, {"n": 37, "mean": _st.fmean(xs), "median": _q(xs, 0.5), "q1": _q(xs, 0.25), "q3": _q(xs, 0.75), "var_sample": _st.variance(xs), "var_population": _st.pvariance(xs), "sd": _st.stdev(xs)})
`,
      wrong: [
        `import numpy as np\n\ndef describe(values):\n    x = np.asarray(values, dtype=float)\n    return {"n": int(x.size), "mean": float(x.mean()), "median": float(np.median(x)), "q1": float(np.quantile(x, 0.25)), "q3": float(np.quantile(x, 0.75)), "var_sample": float(x.var()), "var_population": float(x.var()), "sd": float(x.std())}\n`,
        `import numpy as np\n\ndef describe(values):\n    x = np.asarray(values, dtype=float)\n    return {"n": int(x.size), "mean": float(x.mean()), "median": float(np.median(x)), "q1": float(np.quantile(x, 0.25, method="lower")), "q3": float(np.quantile(x, 0.75, method="lower")), "var_sample": float(x.var(ddof=1)), "var_population": float(x.var(ddof=0)), "sd": float(x.std(ddof=1))}\n`,
      ],
      hints: ["np.median(x), np.quantile(x, 0.25) and np.quantile(x, 0.75).", "x.var(ddof=1) is the sample variance; x.var(ddof=0) (the default!) the population variance.", "Convert NumPy numbers with float() and int() so that the dictionary prints cleanly."],
      docs: [["np.quantile(x, q)", "Linear interpolation by default (\"type 7\", like Excel's PERCENTILE.INC). Other methods exist: say which one you use."], ["ddof", "Delta degrees of freedom: var divides by n − ddof. ddof=1 for a sample that stands for a larger population."], ["Series.describe()", "pandas' summary: count, mean, std (ddof=1), min, quartiles, max."]],
      takeaway: "Same data, same conventions, same numbers as the spreadsheet — now on a thousand rows in one line.",
      skill: "python.descriptive-statistics-in-python.write",
    },
    {
      id: "py4.mean-interval",
      version: 1,
      kind: "function",
      requires: ["numpy", "scipy"],
      timeoutMs: 40000,
      title: "SD, SE and a t interval for a mean",
      mobile: [],
      summit: ["stat.standard-error", "stat.confidence"],
      concepts: ["descriptive-statistics-in-python", "statistical-tests-in-python"],
      goal: "Standard error of the mean and its 95% interval with Student's t — and why the SD does not shrink with more data.",
      instructions: [
        "Write mean_interval(values, conf=0.95) returning (mean, se, low, high): se is the standard error of the mean (sample SD ÷ √n) and the interval uses Student's t with n − 1 degrees of freedom (scipy.stats.t.ppf).",
        "The Finance Lab used z for n ≥ 30. With t, small samples get wider, honest intervals; with large ones, t and z almost agree.",
        "Print the interval for each channel. The interval is about the MEAN basket, not about individual orders.",
      ],
      starter: `import numpy as np
import pandas as pd
from scipy import stats


def mean_interval(values, conf=0.95):
    x = np.asarray(values, dtype=float)
    ...


orders = pd.read_csv("/data/orders.csv")
for channel, group in orders.groupby("channel"):
    print(channel, mean_interval(group["order_value"]))
`,
      solution: `import numpy as np
import pandas as pd
from scipy import stats


def mean_interval(values, conf=0.95):
    x = np.asarray(values, dtype=float)
    n = x.size
    mean = x.mean()
    se = x.std(ddof=1) / np.sqrt(n)
    t = stats.t.ppf((1 + conf) / 2, df=n - 1)
    return float(mean), float(se), float(mean - t * se), float(mean + t * se)


orders = pd.read_csv("/data/orders.csv")
for channel, group in orders.groupby("channel"):
    print(channel, mean_interval(group["order_value"]))
`,
      dataFiles: ORDERS,
      tests: `${ORACLE}
EXPECTED = ${PY(Object.fromEntries(Object.entries(X.orders.by_channel).map(([k, v]) => [k, { mean: v.mean, se: v.se, ci: v.ci95_mean }])))}

def test_channels():
    """Mean, standard error and t interval of every channel match the reference."""
    for ch, e in EXPECTED.items():
        m, se, lo, hi = mean_interval(_values("/data/orders.csv", ch))
        assert _close(m, e["mean"]) and _close(se, e["se"]), (ch, m, se)
        assert _close(lo, e["ci"][0]) and _close(hi, e["ci"][1]), f"{ch}: ({lo:.4f}, {hi:.4f}) instead of ({e['ci'][0]:.4f}, {e['ci'][1]:.4f})"

def test_small_sample_uses_t():
    """A sample of 8 orders (different at every test run): the interval uses t with 7 degrees of freedom, not z."""
    xs = _random.Random(SEED).sample(_values("/data/orders.csv"), 8)
    m, se, lo, hi = mean_interval(xs)
    t = _t_ppf(0.975, 7)
    assert _close(se, _st.stdev(xs) / 8 ** 0.5), "se = sample standard deviation / √n"
    assert _close(hi - lo, 2 * t * se, rel=1e-5), f"width {hi - lo:.4f}, expected {2 * t * se:.4f} (t = {t:.4f})"

def test_other_level():
    """conf=0.90 gives a narrower interval with the right t."""
    xs = _values("/data/orders.csv", "Email")
    m, se, lo, hi = mean_interval(xs, conf=0.90)
    assert _close(hi - lo, 2 * _t_ppf(0.95, len(xs) - 1) * se, rel=1e-5)
`,
      wrong: [
        `import numpy as np\n\ndef mean_interval(values, conf=0.95):\n    x = np.asarray(values, dtype=float)\n    se = x.std(ddof=1) / np.sqrt(x.size)\n    return float(x.mean()), float(se), float(x.mean() - 1.96 * se), float(x.mean() + 1.96 * se)\n`,
        `import numpy as np\nfrom scipy import stats\n\ndef mean_interval(values, conf=0.95):\n    x = np.asarray(values, dtype=float)\n    s = x.std(ddof=1)\n    t = stats.t.ppf((1 + conf) / 2, df=x.size - 1)\n    return float(x.mean()), float(s), float(x.mean() - t * s), float(x.mean() + t * s)\n`,
      ],
      hints: ["se = x.std(ddof=1) / np.sqrt(n).", "For 95%, the t quantile is stats.t.ppf(0.975, df=n - 1); in general (1 + conf) / 2.", "low = mean − t × se, high = mean + t × se."],
      docs: [["SD vs SE", "The SD describes how spread the orders are; it does not shrink with more data. The SE describes how precisely the MEAN is known; it shrinks like 1/√n."], ["scipy.stats.t.ppf(q, df)", "Quantile of Student's t. stats.t.interval(conf, df, loc=mean, scale=se) gives both bounds at once."]],
      takeaway: "The interval is about the mean, and it narrows with more data; the spread of orders does not.",
      skill: "python.statistical-tests-in-python.write",
      objectives: { test_channels: "python.descriptive-statistics-in-python.write" },
    },
    {
      id: "py4.ab-test",
      version: 2,
      kind: "function",
      requires: ["scipy"],
      timeoutMs: 40000,
      title: "Re-analyse the Finance Lab's A/B tests",
      mobile: [],
      summit: ["exp.ztest", "exp.significance", "mission.exp"],
      concepts: ["statistical-tests-in-python"],
      goal: "Absolute and relative lift, pooled z-test and the Newcombe interval — and the same numbers as the Experimentation Review.",
      instructions: [
        "Write ab_test(k1, n1, k2, n2) for a control (k1 conversions out of n1 users) and a treatment (k2 out of n2). Return a dictionary: abs (difference of rates, as a fraction), rel (relative lift, as a fraction), z and p (two-sided pooled two-proportion z-test), ci (95% Newcombe interval for the difference, a pair). Counts must be whole numbers with n >= 1 and 0 <= k <= n; otherwise raise ValueError.",
        "Undefined results are explicit, never zero: when the control rate p1 is 0, rel is None; when the pooled variance is zero (both groups 0% or both 100%), the z-test is not applicable, so z and p are None. abs and the 95% Newcombe interval are still returned. A non-applicable test is not evidence of no effect.",
        "Newcombe's interval combines the Wilson interval of each rate: low = d − √((p2 − l2)² + (u1 − p1)²), high = d + √((u2 − p2)² + (p1 − l1)²). scipy.stats.binomtest(k, n).proportion_ci(method=\"wilson\") gives (l, u).",
        "Check yourself on the Finance Lab's Brightleaf dossier: E1 9,600/400,000 vs 10,080/400,000; E2 48/1,500 vs 63/1,500; E4 2,100/60,000 vs 2,400/60,000 — and Newcombe's published example, 48/80 vs 56/70 → 0.0524 to 0.3339.",
      ],
      starter: `import math
from scipy import stats


def ab_test(k1, n1, k2, n2):
    ...


print(ab_test(9600, 400000, 10080, 400000))
`,
      solution: `import math
from scipy import stats


def wilson(k, n):
    ci = stats.binomtest(k, n).proportion_ci(confidence_level=0.95, method="wilson")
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
    d = p2 - p1
    pooled = (k1 + k2) / (n1 + n2)
    se = math.sqrt(pooled * (1 - pooled) * (1 / n1 + 1 / n2))
    if se == 0:
        z = None
        p = None
    else:
        z = d / se
        p = 2 * stats.norm.sf(abs(z))
    rel = None if p1 == 0 else p2 / p1 - 1
    l1, u1 = wilson(k1, n1)
    l2, u2 = wilson(k2, n2)
    low = d - math.sqrt((p2 - l2) ** 2 + (u1 - p1) ** 2)
    high = d + math.sqrt((u2 - p2) ** 2 + (p1 - l1) ** 2)
    return {"abs": d, "rel": rel, "z": z, "p": p, "ci": (low, high)}


print(ab_test(9600, 400000, 10080, 400000))
`,
      tests: `${ORACLE}
SUMMIT = ${PY(Object.fromEntries(["E1", "E2", "E4", "newcombe_paper"].map((k) => [k, X.summit[k]])))}

def _same(got, e, keys=("abs", "rel", "z", "p")):
    for k in keys:
        assert _close(float(got[k]), e[k], rel=1e-6, abs_=1e-12), f"{k}: {got[k]!r}, expected {e[k]:.6g}"
    assert _close(float(got["ci"][0]), e["ci"][0], rel=1e-5) and _close(float(got["ci"][1]), e["ci"][1], rel=1e-5), f"ci {tuple(got['ci'])}, expected {tuple(e['ci'])}"

def test_newcombe_paper():
    """Newcombe (1998), 48/80 vs 56/70: the interval is 0.0524 to 0.3339."""
    e = SUMMIT["newcombe_paper"]
    _same(ab_test(e["k1"], e["n1"], e["k2"], e["n2"]), e)

def test_summit_dossier():
    """E1, E2 and E4 of the Experimentation Review give the Finance Lab's figures."""
    for k in ("E1", "E2", "E4"):
        e = SUMMIT[k]
        _same(ab_test(e["k1"], e["n1"], e["k2"], e["n2"]), e)

def test_new_counts():
    """Other counts (different at every test run), checked with the standard library."""
    rnd = _random.Random(SEED)
    n1, n2 = rnd.randint(500, 20000), rnd.randint(500, 20000)
    k1, k2 = rnd.randint(20, n1 // 5), rnd.randint(20, n2 // 5)
    _same(ab_test(k1, n1, k2, n2), _ab(k1, n1, k2, n2))

def _rejects(*args):
    try:
        ab_test(*args)
    except ValueError:
        return True
    except Exception:
        return False
    return False

def test_zero_conversions():
    """Both groups at 0%: relative lift and z-test are undefined; abs and interval are defined."""
    r = ab_test(0, 100, 0, 120)
    assert r["abs"] == 0 and r["rel"] is None and r["z"] is None and r["p"] is None
    low, high = r["ci"]
    assert _m.isfinite(low) and _m.isfinite(high) and low < 0 < high

def test_all_converted():
    """Both groups at 100%: relative lift is 0, z-test is not applicable, abs is 0."""
    r = ab_test(100, 100, 120, 120)
    assert r["abs"] == 0 and r["rel"] == 0 and r["z"] is None and r["p"] is None
    low, high = r["ci"]
    assert _m.isfinite(low) and _m.isfinite(high) and low < 0 < high

def test_zero_control_and_mixed_extremes():
    """A zero control rate makes rel None; mixed 0%/100% samples keep a defined z-test and interval."""
    e = _ab(0, 100, 10, 100)
    r = ab_test(0, 100, 10, 100)
    assert r["rel"] is None
    assert _close(r["abs"], e["abs"]) and _close(r["z"], e["z"]) and _close(r["p"], e["p"])
    assert _close(r["ci"][0], e["ci"][0], rel=1e-5) and _close(r["ci"][1], e["ci"][1], rel=1e-5)
    top = ab_test(0, 100, 100, 100)
    assert top["rel"] is None and _close(top["abs"], 1.0) and _m.isfinite(top["z"]) and top["p"] < 0.05
    assert _m.isfinite(top["ci"][0]) and _m.isfinite(top["ci"][1]) and top["ci"][0] <= top["abs"] <= top["ci"][1]
    reverse = ab_test(100, 100, 0, 100)
    assert _close(reverse["rel"], -1.0) and _close(reverse["abs"], -1.0) and _m.isfinite(reverse["z"]) and reverse["p"] < 0.05
    assert _m.isfinite(reverse["ci"][0]) and _m.isfinite(reverse["ci"][1]) and reverse["ci"][0] <= reverse["abs"] <= reverse["ci"][1]

def test_invalid_samples():
    """Non-integer, out-of-range, negative, zero-denominator and non-finite inputs raise ValueError."""
    bad = [(0, 0, 0, 10), (1, -10, 1, 10), (-1, 10, 1, 10), (11, 10, 1, 10), (1, 10, 12, 10), (1.5, 10, 1, 10), (1, 10, 2, 10.0), (True, 10, 1, 10), (float("nan"), 10, 1, 10), (1, 10, float("inf"), 10)]
    assert all(_rejects(*args) for args in bad), [args for args in bad if not _rejects(*args)]
`,
      wrong: [
        `import math\nfrom scipy import stats\n\ndef ab_test(k1, n1, k2, n2):\n    p1, p2 = k1 / n1, k2 / n2\n    se = math.sqrt(p1 * (1 - p1) / n1 + p2 * (1 - p2) / n2)\n    z = (p2 - p1) / se\n    d = p2 - p1\n    return {"abs": d, "rel": p2 / p1 - 1, "z": z, "p": 2 * stats.norm.sf(abs(z)), "ci": (d - 1.96 * se, d + 1.96 * se)}\n`,
        `import math\nfrom scipy import stats\n\ndef ab_test(k1, n1, k2, n2):\n    p1, p2 = k1 / n1, k2 / n2\n    pooled = (k1 + k2) / (n1 + n2)\n    se = math.sqrt(pooled * (1 - pooled) * (1 / n1 + 1 / n2))\n    z = (p2 - p1) / se\n    d = p2 - p1\n    return {"abs": d, "rel": p2 / p1 - 1, "z": z, "p": stats.norm.sf(abs(z)), "ci": (d - 1.96 * se, d + 1.96 * se)}\n`,
      ],
      hints: ["Pooled rate: (k1 + k2) / (n1 + n2); se = √(pooled (1 − pooled) (1/n1 + 1/n2)). Validate whole counts first (n >= 1, 0 <= k <= n), else raise ValueError.", "Two-sided p-value: 2 × stats.norm.sf(|z|). If the pooled variance is zero, z and p are None — the test is not applicable.", "Wilson bounds: ci = stats.binomtest(k, n).proportion_ci(method=\"wilson\"); then ci.low, ci.high. Relative lift is None when the control rate is 0."],
      docs: [["Pooled z-test", "Under H0 both groups share one rate, estimated by pooling. The Finance Lab's standard method."], ["Newcombe hybrid score interval", "Interval for p2 − p1 built from two Wilson intervals; behaves well with small counts (Newcombe, Statistics in Medicine 17, 1998)."], ["A p-value is not P(H0 is true)", "It is the probability, if H0 were true, of a difference at least as large as observed."], ["Undefined is not 'not significant'", "A zero control rate leaves relative lift undefined; a zero pooled variance makes the z-test not applicable (z and p are None). Neither means there is no effect; use Fisher's exact test for extremes and small counts."]],
      takeaway: "Python, the spreadsheet and the Finance Lab agree to the sixth decimal: the method is the same, only the tool changed. When a lift or the z-test is mathematically undefined, return None explicitly — never 0 or 'not significant'.",
      skill: "python.statistical-tests-in-python.write",
    },
    {
      id: "py4.srm",
      version: 1,
      kind: "function",
      requires: ["pandas", "scipy"],
      timeoutMs: 40000,
      title: "Check the split before reading a test",
      mobile: ["py-11"],
      summit: ["exp.srm"],
      concepts: ["statistical-tests-in-python", "data-validation"],
      goal: "Count users per variant from raw data and test the split: a sample ratio mismatch means no reading.",
      instructions: [
        "/data/checkout.csv and /data/banner.csv have one row per user of a randomised test (variant A or B, converted 0/1). Both were planned 50/50.",
        "Write check_split(path, planned=0.5) returning a dictionary: n_a, n_b, conv_a, conv_b, srm_p (chi-square test of the counts against the planned split, scipy.stats.chisquare) and readable (False when srm_p < 0.001, the common threshold).",
        "Then look at banner.csv's conversion: is its p-value worth anything?",
      ],
      starter: `import pandas as pd
from scipy import stats


def check_split(path, planned=0.5):
    df = pd.read_csv(path)
    ...


for name in ["checkout", "banner"]:
    print(name, check_split(f"/data/{name}.csv"))
`,
      solution: `import pandas as pd
from scipy import stats


def check_split(path, planned=0.5):
    df = pd.read_csv(path)
    counts = df.groupby("variant")["converted"].agg(["size", "sum"])
    n_a, n_b = int(counts.loc["A", "size"]), int(counts.loc["B", "size"])
    total = n_a + n_b
    srm = stats.chisquare([n_a, n_b], f_exp=[total * planned, total * (1 - planned)])
    return {
        "n_a": n_a, "n_b": n_b,
        "conv_a": int(counts.loc["A", "sum"]), "conv_b": int(counts.loc["B", "sum"]),
        "srm_p": float(srm.pvalue), "readable": bool(srm.pvalue >= 0.001),
    }


for name in ["checkout", "banner"]:
    print(name, check_split(f"/data/{name}.csv"))
`,
      dataFiles: EXPS,
      tests: `${ORACLE}
EXPECTED = ${PY({ checkout: X.checkout, banner: X.banner })}

def _chi_p(n1, n2, planned=0.5):
    e1, e2 = (n1 + n2) * planned, (n1 + n2) * (1 - planned)
    chi2 = (n1 - e1) ** 2 / e1 + (n2 - e2) ** 2 / e2
    return _m.erfc(_m.sqrt(chi2 / 2))

def test_counts():
    """Users and conversions per variant are counted from the raw rows."""
    for name, e in EXPECTED.items():
        got = check_split(f"/data/{name}.csv")
        t = e["test"]
        assert (got["n_a"], got["n_b"], got["conv_a"], got["conv_b"]) == (t["n1"], t["n2"], t["k1"], t["k2"]), (name, got)

def test_banner_is_not_readable():
    """banner.csv has a sample ratio mismatch (p far below 0.001); checkout.csv does not."""
    b, c = check_split("/data/banner.csv"), check_split("/data/checkout.csv")
    assert _close(b["srm_p"], EXPECTED["banner"]["srm"]["p"], rel=1e-5) and _close(c["srm_p"], EXPECTED["checkout"]["srm"]["p"], rel=1e-5)
    assert b["readable"] is False and c["readable"] is True

def test_other_split():
    """A test planned 30/70 (different at every test run)."""
    import csv
    rnd = _random.Random(SEED)
    n = rnd.randint(2000, 6000)
    rows = [{"user_id": f"x{i}", "variant": "A" if rnd.random() < 0.3 else "B", "converted": int(rnd.random() < 0.05), "revenue": "0"} for i in range(n)]
    with open("/data/other.csv", "w", newline="") as f:
        w = csv.DictWriter(f, fieldnames=list(rows[0])); w.writeheader(); w.writerows(rows)
    na = sum(r["variant"] == "A" for r in rows)
    got = check_split("/data/other.csv", planned=0.3)
    assert (got["n_a"], got["n_b"]) == (na, n - na)
    assert _close(got["srm_p"], _chi_p(na, n - na, 0.3), rel=1e-5), (got["srm_p"], _chi_p(na, n - na, 0.3))
`,
      wrong: [
        `import pandas as pd\nfrom scipy import stats\n\ndef check_split(path, planned=0.5):\n    df = pd.read_csv(path)\n    c = df.groupby("variant")["converted"].agg(["size", "sum"])\n    n_a, n_b = int(c.loc["A", "size"]), int(c.loc["B", "size"])\n    p = stats.chisquare([n_a, n_b]).pvalue\n    return {"n_a": n_a, "n_b": n_b, "conv_a": int(c.loc["A", "sum"]), "conv_b": int(c.loc["B", "sum"]), "srm_p": float(p), "readable": bool(p >= 0.05)}\n`,
      ],
      hints: ["df.groupby(\"variant\")[\"converted\"].agg([\"size\", \"sum\"]) gives users and conversions per variant.", "stats.chisquare(observed, f_exp=expected): expected = total × planned and total × (1 − planned).", "readable = srm_p >= 0.001."],
      docs: [["Sample ratio mismatch (SRM)", "If the split differs from the plan more than chance allows, something filtered users unevenly (redirects, bots, tracking): the groups are no longer comparable."], ["Why 0.001", "A common convention for SRM alerts (Kohavi, Tang & Xu, 2020): strict, because many tests are checked."]],
      takeaway: "Check the split first: banner.csv's “significant” p-value is meaningless — the groups are not comparable.",
      skill: "python.statistical-tests-in-python.write",
      objectives: { test_counts: "python.data-validation.write" },
    },
    {
      id: "py4.power",
      version: 1,
      kind: "function",
      requires: ["numpy", "scipy"],
      timeoutMs: 40000,
      title: "Sample size, and power by simulation",
      mobile: [],
      summit: ["exp.power"],
      concepts: ["statistical-tests-in-python", "reproducible-analysis"],
      goal: "The sample size for a lift worth detecting — then check it by simulating many tests with a seeded generator.",
      instructions: [
        "Write sample_size(p1, p2, power=0.8, alpha=0.05): users per group for a two-sided test (normal approximation, as in the Finance Lab): n = (z₁₋α/₂ √(2 p̄ (1 − p̄)) + z_power √(p1 (1 − p1) + p2 (1 − p2)))² / (p2 − p1)², rounded up, with p̄ = (p1 + p2) / 2.",
        "Write simulate_power(p1, p2, n, sims=2000, seed=1): draw sims tests of n users per group with numpy.random.default_rng(seed) (rng.binomial), run the pooled z-test on each, and return the share with p < 0.05.",
        "10% → 12% needs 3,841 per group (the Finance Lab's figure). Does your simulation find about 80%?",
      ],
      starter: `import math
import numpy as np
from scipy import stats


def sample_size(p1, p2, power=0.8, alpha=0.05):
    ...


def simulate_power(p1, p2, n, sims=2000, seed=1):
    rng = np.random.default_rng(seed)
    ...


n = sample_size(0.10, 0.12)
print(n, simulate_power(0.10, 0.12, n))
`,
      solution: `import math
import numpy as np
from scipy import stats


def sample_size(p1, p2, power=0.8, alpha=0.05):
    za = stats.norm.ppf(1 - alpha / 2)
    zb = stats.norm.ppf(power)
    pbar = (p1 + p2) / 2
    num = (za * math.sqrt(2 * pbar * (1 - pbar)) + zb * math.sqrt(p1 * (1 - p1) + p2 * (1 - p2))) ** 2
    return math.ceil(num / (p2 - p1) ** 2)


def simulate_power(p1, p2, n, sims=2000, seed=1):
    rng = np.random.default_rng(seed)
    k1 = rng.binomial(n, p1, size=sims)
    k2 = rng.binomial(n, p2, size=sims)
    pooled = (k1 + k2) / (2 * n)
    se = np.sqrt(pooled * (1 - pooled) * (2 / n))
    z = (k2 - k1) / n / se
    p = 2 * stats.norm.sf(np.abs(z))
    return float(np.mean(p < 0.05))


n = sample_size(0.10, 0.12)
print(n, simulate_power(0.10, 0.12, n))
`,
      tests: `${ORACLE}
def _n(p1, p2, power=0.8, alpha=0.05):
    za, zb = _N.inv_cdf(1 - alpha / 2), _N.inv_cdf(power); pbar = (p1 + p2) / 2
    return _m.ceil((za * _m.sqrt(2 * pbar * (1 - pbar)) + zb * _m.sqrt(p1 * (1 - p1) + p2 * (1 - p2))) ** 2 / (p2 - p1) ** 2)

def test_finance_lab_figure():
    """10% → 12%, 80% power, α = 5%: ${X.summit.sample_size_10_12} users per group."""
    assert sample_size(0.10, 0.12) == ${X.summit.sample_size_10_12}, sample_size(0.10, 0.12)

def test_other_effects():
    """Other rates and power (different at every test run), checked with the standard library."""
    rnd = _random.Random(SEED)
    p1 = rnd.uniform(0.02, 0.2); p2 = p1 * rnd.uniform(1.1, 1.5); pw = rnd.choice([0.8, 0.9])
    assert sample_size(p1, p2, power=pw) == _n(p1, p2, pw), (p1, p2, pw)

def test_simulation():
    """The simulation is reproducible with its seed, finds about the planned power, and about 5% when there is no effect."""
    a, b = simulate_power(0.10, 0.12, 3841, sims=2000, seed=SEED), simulate_power(0.10, 0.12, 3841, sims=2000, seed=SEED)
    assert a == b, "the same seed must give the same result"
    assert 0.76 <= a <= 0.84, f"power {a:.3f}: expected about 0.80"
    aa = simulate_power(0.10, 0.10, 3841, sims=2000, seed=SEED + 1)
    assert 0.03 <= aa <= 0.07, f"with no effect, {aa:.3f} of tests are 'significant': expected about 0.05"
`,
      wrong: [
        `import math\nimport numpy as np\nfrom scipy import stats\n\ndef sample_size(p1, p2, power=0.8, alpha=0.05):\n    za = stats.norm.ppf(1 - alpha)\n    zb = stats.norm.ppf(power)\n    pbar = (p1 + p2) / 2\n    return math.ceil((za * math.sqrt(2 * pbar * (1 - pbar)) + zb * math.sqrt(p1 * (1 - p1) + p2 * (1 - p2))) ** 2 / (p2 - p1) ** 2)\n\ndef simulate_power(p1, p2, n, sims=2000, seed=1):\n    rng = np.random.default_rng()\n    k1 = rng.binomial(n, p1, size=sims); k2 = rng.binomial(n, p2, size=sims)\n    pooled = (k1 + k2) / (2 * n)\n    z = (k2 - k1) / n / np.sqrt(pooled * (1 - pooled) * (2 / n))\n    return float(np.mean(2 * stats.norm.sf(np.abs(z)) < 0.05))\n`,
      ],
      hints: ["z₁₋α/₂ = stats.norm.ppf(1 − alpha / 2) (two-sided!), z_power = stats.norm.ppf(power).", "rng.binomial(n, p1, size=sims) draws sims conversion counts at once.", "Vectorise the z-test: work on whole arrays k1 and k2, then np.mean(p < 0.05)."],
      docs: [["Power", "The probability that the test detects an effect of the planned size. 80% is common; it is decided before the test."], ["numpy.random.default_rng(seed)", "A generator with its own seed: the same seed gives the same draws, on any computer with the same NumPy."], ["Seeds in reports", "Write the seed next to every simulated figure: anyone can rerun it."]],
      takeaway: "The formula and the simulation agree: power is planned before the test, with a seed anyone can rerun.",
      skill: "python.statistical-tests-in-python.write",
      objectives: { test_simulation: "python.reproducible-analysis.write" },
    },
    {
      id: "py4.bootstrap",
      version: 1,
      kind: "function",
      requires: ["numpy"],
      timeoutMs: 40000,
      title: "A bootstrap interval for the median basket",
      mobile: [],
      summit: ["stat.confidence", "stat.outliers"],
      concepts: ["descriptive-statistics-in-python", "reproducible-analysis"],
      goal: "Resample with replacement to get an interval for a statistic with no simple formula — reproducibly.",
      instructions: [
        "Write bootstrap_ci(values, stat=np.median, n_boot=5000, conf=0.95, seed=0): draw n_boot resamples of the same size, with replacement, using numpy.random.default_rng(seed); compute stat on each; return (estimate, low, high) where estimate is stat(values) and low/high are the percentiles of the resampled statistics (2.5% and 97.5% for 95%).",
        "This is the simplest bootstrap (percentile). It needs a sample that represents the population and independent rows; it is poor for very small samples or extreme statistics (like the maximum).",
        "Compare, for the mean, your bootstrap interval with the t interval of py4.mean-interval: they should be close.",
      ],
      starter: `import numpy as np
import pandas as pd


def bootstrap_ci(values, stat=np.median, n_boot=5000, conf=0.95, seed=0):
    x = np.asarray(values, dtype=float)
    rng = np.random.default_rng(seed)
    ...


orders = pd.read_csv("/data/orders.csv")
social = orders.loc[orders["channel"] == "Social", "order_value"]
print(bootstrap_ci(social))
print(bootstrap_ci(social, stat=np.mean))
`,
      solution: `import numpy as np
import pandas as pd


def bootstrap_ci(values, stat=np.median, n_boot=5000, conf=0.95, seed=0):
    x = np.asarray(values, dtype=float)
    rng = np.random.default_rng(seed)
    idx = rng.integers(0, x.size, size=(n_boot, x.size))
    stats_ = np.array([stat(x[i]) for i in idx])
    alpha = (1 - conf) / 2
    low, high = np.quantile(stats_, [alpha, 1 - alpha])
    return float(stat(x)), float(low), float(high)


orders = pd.read_csv("/data/orders.csv")
social = orders.loc[orders["channel"] == "Social", "order_value"]
print(bootstrap_ci(social))
print(bootstrap_ci(social, stat=np.mean))
`,
      dataFiles: ORDERS,
      tests: `${ORACLE}
import numpy as _np
MEANS = ${PY(Object.fromEntries(Object.entries(X.orders.by_channel).map(([k, v]) => [k, v.ci95_mean])))}

def test_reproducible():
    """The same seed gives the same interval; another seed gives a close one."""
    xs = _values("/data/orders.csv", "Social")
    # The mean (a continuous statistic) shows whether the draws really repeat.
    m1, m2 = bootstrap_ci(xs, stat=_np.mean, seed=SEED), bootstrap_ci(xs, stat=_np.mean, seed=SEED)
    assert m1 == m2, "the same seed must give exactly the same result"
    assert bootstrap_ci(xs, stat=_np.mean, seed=SEED + 1) != m1, "another seed should give other draws"
    a = bootstrap_ci(xs, seed=SEED)
    c = bootstrap_ci(xs, seed=SEED + 1)
    assert abs(c[1] - a[1]) < 0.06 * a[0] and abs(c[2] - a[2]) < 0.06 * a[0], (a, c)

def test_median_interval():
    """The estimate is the sample median, inside its interval, and the interval is not degenerate."""
    xs = _values("/data/orders.csv", "Social")
    est, lo, hi = bootstrap_ci(xs, seed=SEED)
    assert _close(est, _q(xs, 0.5)), est
    assert lo < est < hi and (hi - lo) > 0.02 * est, (lo, est, hi)

def test_mean_matches_t():
    """For the mean of a channel, the bootstrap interval is close to the t interval (within 5% of the mean)."""
    for ch in ("Search", "Email"):
        xs = _values("/data/orders.csv", ch)
        est, lo, hi = bootstrap_ci(xs, stat=_np.mean, seed=SEED)
        tl, th = MEANS[ch]
        assert abs(lo - tl) < 0.05 * est and abs(hi - th) < 0.05 * est, (ch, (lo, hi), (tl, th))
`,
      wrong: [
        `import numpy as np\n\ndef bootstrap_ci(values, stat=np.median, n_boot=5000, conf=0.95, seed=0):\n    x = np.asarray(values, dtype=float)\n    rng = np.random.default_rng()\n    s = np.array([stat(rng.choice(x, x.size)) for _ in range(n_boot)])\n    return float(stat(x)), float(np.quantile(s, 0.025)), float(np.quantile(s, 0.975))\n`,
        `import numpy as np\n\ndef bootstrap_ci(values, stat=np.median, n_boot=5000, conf=0.95, seed=0):\n    x = np.asarray(values, dtype=float)\n    rng = np.random.default_rng(seed)\n    s = np.array([stat(rng.choice(x, x.size, replace=False)) for _ in range(n_boot)])\n    return float(stat(x)), float(np.quantile(s, 0.025)), float(np.quantile(s, 0.975))\n`,
      ],
      hints: ["rng.integers(0, n, size=(n_boot, n)) gives n_boot rows of indices drawn with replacement.", "Apply stat to x[i] for each row i, then np.quantile(results, [0.025, 0.975]).", "Without replacement, every resample is the sample itself (reordered): the interval collapses."],
      docs: [["Bootstrap (percentile)", "Resample the data with replacement many times; the spread of the statistic across resamples estimates its sampling variability (Efron, 1979)."], ["When not to trust it", "Tiny samples, dependent rows (weekly series), statistics at the edges (max, min). Better variants exist (BCa, studentised); the percentile method is the honest first step."]],
      takeaway: "No formula for the median's interval? Resample — with a seed, and with its assumptions stated.",
      skill: "python.reproducible-analysis.write",
      objectives: { test_median_interval: "python.descriptive-statistics-in-python.write", test_mean_matches_t: "python.descriptive-statistics-in-python.write" },
    },
    {
      id: "py4.paired",
      version: 1,
      kind: "function",
      requires: ["pandas", "scipy"],
      timeoutMs: 40000,
      title: "A paired comparison: two prompts on the same questions",
      mobile: ["py-ia-1"],
      summit: ["exp.design", "exp.fisher"],
      concepts: ["statistical-tests-in-python"],
      goal: "When both versions answer the same items, compare them pair by pair (McNemar), not as two independent samples.",
      instructions: [
        "/data/prompt-eval.csv: 400 support questions, each answered by prompt A and prompt B (a_correct, b_correct: 1 right, 0 wrong). It is the shape of an AI evaluation.",
        "Write mcnemar(a, b) returning a dictionary: acc_a, acc_b, a_wrong_b_right, a_right_b_wrong, and p — McNemar's exact test: only the questions where A and B disagree inform the comparison; under H0 each disagreement goes either way with probability 1/2, so p = scipy.stats.binomtest(min(b01, b10), b01 + b10, 0.5).pvalue.",
        "Then compare with a two-proportion z-test on the accuracies as if they were independent groups. Why is it so different?",
      ],
      starter: `import pandas as pd
from scipy import stats


def mcnemar(a, b):
    ...


ev = pd.read_csv("/data/prompt-eval.csv")
print(mcnemar(ev["a_correct"], ev["b_correct"]))
`,
      solution: `import pandas as pd
from scipy import stats


def mcnemar(a, b):
    a, b = list(a), list(b)
    b01 = sum(1 for x, y in zip(a, b) if x == 0 and y == 1)
    b10 = sum(1 for x, y in zip(a, b) if x == 1 and y == 0)
    p = stats.binomtest(min(b01, b10), b01 + b10, 0.5).pvalue if b01 + b10 else 1.0
    return {"acc_a": sum(a) / len(a), "acc_b": sum(b) / len(b), "a_wrong_b_right": b01, "a_right_b_wrong": b10, "p": float(p)}


ev = pd.read_csv("/data/prompt-eval.csv")
print(mcnemar(ev["a_correct"], ev["b_correct"]))
`,
      dataFiles: { "prompt-eval.csv": "datasets/experiments/prompt-eval.csv" },
      tests: `${ORACLE}
E = ${PY(X.prompt_eval)}

def _mcnemar_p(b01, b10):
    n = b01 + b10
    if n == 0: return 1.0
    return min(1.0, 2 * sum(_m.comb(n, i) for i in range(min(b01, b10) + 1)) / 2 ** n)

def _read():
    import csv
    rows = list(csv.DictReader(open("/data/prompt-eval.csv")))
    return [int(r["a_correct"]) for r in rows], [int(r["b_correct"]) for r in rows]

def test_evaluation():
    """Accuracies ${(X.prompt_eval.acc_a * 100).toFixed(2)}% and ${(X.prompt_eval.acc_b * 100).toFixed(2)}%, ${X.prompt_eval.a_wrong_b_right} vs ${X.prompt_eval.a_right_b_wrong} disagreements, exact p ≈ ${X.prompt_eval.mcnemar_p.toFixed(4)}."""
    got = mcnemar(*_read())
    assert (got["a_wrong_b_right"], got["a_right_b_wrong"]) == (E["a_wrong_b_right"], E["a_right_b_wrong"]), got
    assert _close(got["acc_a"], E["acc_a"]) and _close(got["acc_b"], E["acc_b"])
    assert _close(got["p"], E["mcnemar_p"], rel=1e-6), f"p = {got['p']}, expected {E['mcnemar_p']:.6g} (McNemar exact, not an independent test)"

def test_other_evaluation():
    """Another paired evaluation (different at every test run), checked with exact binomial sums."""
    rnd = _random.Random(SEED)
    a = [int(rnd.random() < 0.7) for _ in range(150)]
    b = [x if rnd.random() < 0.85 else 1 - x for x in a]
    got = mcnemar(a, b)
    b01 = sum(1 for x, y in zip(a, b) if (x, y) == (0, 1)); b10 = sum(1 for x, y in zip(a, b) if (x, y) == (1, 0))
    assert (got["a_wrong_b_right"], got["a_right_b_wrong"]) == (b01, b10)
    assert _close(got["p"], _mcnemar_p(b01, b10), rel=1e-6)
`,
      wrong: [
        `import math\nfrom scipy import stats\n\ndef mcnemar(a, b):\n    a, b = list(a), list(b)\n    n = len(a)\n    k1, k2 = sum(a), sum(b)\n    pool = (k1 + k2) / (2 * n)\n    z = (k2 - k1) / n / math.sqrt(pool * (1 - pool) * 2 / n)\n    b01 = sum(1 for x, y in zip(a, b) if x == 0 and y == 1)\n    b10 = sum(1 for x, y in zip(a, b) if x == 1 and y == 0)\n    return {"acc_a": k1 / n, "acc_b": k2 / n, "a_wrong_b_right": b01, "a_right_b_wrong": b10, "p": float(2 * stats.norm.sf(abs(z)))}\n`,
      ],
      hints: ["Count the two kinds of disagreement: A wrong & B right (b01), A right & B wrong (b10).", "Questions both got right (or both wrong) say nothing about which prompt is better.", "stats.binomtest(min(b01, b10), b01 + b10, 0.5).pvalue is two-sided."],
      docs: [["Paired data", "Each item is measured twice (A and B). Differences between items (easy vs hard questions) cancel out in the pairs — that precision is lost if you treat A and B as independent groups."], ["McNemar's test", "Uses only the discordant pairs. Exact version: a binomial test with p = 1/2."], ["Independent vs paired", "Users randomised to A or B → independent groups (z-test). The same items scored by A and B → paired (McNemar, paired bootstrap)."]],
      takeaway: "Same data, two methods: p ≈ 0.26 treated as independent, p ≈ 0.009 paired. The design decides the method.",
      skill: "python.statistical-tests-in-python.write",
    },
    {
      id: "py4.welch",
      version: 1,
      kind: "function",
      requires: ["pandas", "scipy"],
      timeoutMs: 40000,
      title: "Compare two means — and say what it does not prove",
      mobile: ["py-11"],
      summit: ["stat.sample", "stat.correlation"],
      concepts: ["statistical-tests-in-python"],
      goal: "Welch's t-test and the interval for a difference of means — on observational channels, where it describes, not explains.",
      instructions: [
        "Write compare_means(x, y) returning a dictionary: diff (mean of y − mean of x), t, df, p (Welch's t-test, unequal variances: scipy.stats.ttest_ind(y, x, equal_var=False)) and ci (95% interval for the difference, result.confidence_interval()).",
        "Apply it to Social (x) and Email (y) order values. Email baskets are larger — but channels were not assigned at random: Email reaches existing customers. The test says the difference is unlikely to be chance; it does not say Email causes larger baskets.",
      ],
      starter: `import pandas as pd
from scipy import stats


def compare_means(x, y):
    ...


orders = pd.read_csv("/data/orders.csv")
by = {ch: g["order_value"] for ch, g in orders.groupby("channel")}
print(compare_means(by["Social"], by["Email"]))
`,
      solution: `import pandas as pd
from scipy import stats


def compare_means(x, y):
    r = stats.ttest_ind(y, x, equal_var=False)
    ci = r.confidence_interval(confidence_level=0.95)
    return {"diff": float(pd.Series(y).mean() - pd.Series(x).mean()), "t": float(r.statistic), "df": float(r.df), "p": float(r.pvalue), "ci": (float(ci.low), float(ci.high))}


orders = pd.read_csv("/data/orders.csv")
by = {ch: g["order_value"] for ch, g in orders.groupby("channel")}
print(compare_means(by["Social"], by["Email"]))
`,
      dataFiles: ORDERS,
      tests: `${ORACLE}
E = ${PY(X.orders.welch_social_vs_email)}

def _welch(x, y):
    n1, n2 = len(x), len(y); v1, v2 = _st.variance(x), _st.variance(y); se = _m.sqrt(v1 / n1 + v2 / n2)
    df = (v1 / n1 + v2 / n2) ** 2 / ((v1 / n1) ** 2 / (n1 - 1) + (v2 / n2) ** 2 / (n2 - 1))
    d = _st.fmean(y) - _st.fmean(x); t = d / se; tc = _t_ppf(0.975, df)
    return {"diff": d, "t": t, "df": df, "p": 2 * (1 - _t_cdf(abs(t), df)), "ci": (d - tc * se, d + tc * se)}

def _same(got, e):
    for k in ("diff", "t", "df"):
        assert _close(float(got[k]), e[k], rel=1e-6), f"{k}: {got[k]!r}, expected {e[k]:.6g}"
    assert _close(float(got["p"]), e["p"], rel=1e-4, abs_=1e-12), f"p: {got['p']!r}, expected {e['p']:.6g}"
    assert _close(float(got["ci"][0]), e["ci"][0], rel=1e-5) and _close(float(got["ci"][1]), e["ci"][1], rel=1e-5), got["ci"]

def test_social_vs_email():
    """Social vs Email: the difference, Welch's t, its degrees of freedom, p and interval match the reference."""
    _same(compare_means(_values("/data/orders.csv", "Social"), _values("/data/orders.csv", "Email")), E)

def test_other_groups():
    """Two random samples of orders (different at every test run), unequal sizes, checked with the standard library."""
    rnd = _random.Random(SEED)
    xs = rnd.sample(_values("/data/orders.csv", "Search"), 40); ys = rnd.sample(_values("/data/orders.csv", "Affiliates"), 25)
    _same(compare_means(xs, ys), _welch(xs, ys))
`,
      wrong: [
        `import pandas as pd\nfrom scipy import stats\n\ndef compare_means(x, y):\n    r = stats.ttest_ind(y, x)\n    ci = r.confidence_interval()\n    return {"diff": float(pd.Series(y).mean() - pd.Series(x).mean()), "t": float(r.statistic), "df": float(r.df), "p": float(r.pvalue), "ci": (float(ci.low), float(ci.high))}\n`,
      ],
      hints: ["stats.ttest_ind(y, x, equal_var=False) is Welch's test; its result has .statistic, .pvalue and .df.", "r.confidence_interval(confidence_level=0.95) gives the interval for mean(y) − mean(x).", "Order matters: (y, x) gives y − x."],
      docs: [["Welch's t-test", "Compares two means without assuming equal variances — the safer default."], ["Observational comparison", "Channels differ in who they reach. A difference between channels is a description; to measure an effect, randomise (an A/B test)."]],
      takeaway: "“Significant” here means “unlikely to be chance”, not “caused by the channel”.",
      skill: "python.statistical-tests-in-python.write",
    },
    {
      id: "py4.regression",
      version: 1,
      kind: "function",
      requires: ["scipy"],
      timeoutMs: 40000,
      title: "Correlation and a simple regression",
      mobile: ["py-11"],
      summit: ["stat.correlation"],
      concepts: ["statistical-tests-in-python", "descriptive-statistics-in-python"],
      goal: "Pearson's r and a least-squares line of weekly conversions on spend — and the limits of reading it.",
      instructions: [
        "The Search campaign rows of the Q3 export (Module 3, cleaned) are given as spend and conversions lists. Write fit(x, y) returning a dictionary: r (Pearson correlation), slope and intercept of the least-squares line y = intercept + slope × x (scipy.stats.linregress).",
        "Read it: slope ≈ conversions per extra euro across weeks and campaigns. It mixes two campaigns (brand and generic), and the weeks are not independent draws: the slope describes these 24 points, it is not the return of the next euro.",
      ],
      starter: `from scipy import stats

# Search campaign-weeks of the Q3 export, cleaned (Module 3 rules).
SPEND = ${PY(X.search_regression.spend)}
CONVERSIONS = ${PY(X.search_regression.conversions)}


def fit(x, y):
    ...


print(fit(SPEND, CONVERSIONS))
`,
      solution: `from scipy import stats

# Search campaign-weeks of the Q3 export, cleaned (Module 3 rules).
SPEND = ${PY(X.search_regression.spend)}
CONVERSIONS = ${PY(X.search_regression.conversions)}


def fit(x, y):
    r = stats.linregress(x, y)
    return {"r": float(r.rvalue), "slope": float(r.slope), "intercept": float(r.intercept)}


print(fit(SPEND, CONVERSIONS))
`,
      tests: `${ORACLE}
E = ${PY({ r: X.search_regression.r, slope: X.search_regression.slope, intercept: X.search_regression.intercept })}
SPEND_REF = ${PY(X.search_regression.spend)}
CONV_REF = ${PY(X.search_regression.conversions)}

def test_search():
    """Search, ${X.search_regression.n} campaign-weeks: r ≈ ${X.search_regression.r.toFixed(3)}, slope ≈ ${X.search_regression.slope.toFixed(4)} conversions per €."""
    got = fit(SPEND_REF, CONV_REF)
    for k in ("r", "slope", "intercept"):
        assert _close(float(got[k]), E[k], rel=1e-6), f"{k}: {got[k]!r}, expected {E[k]:.6g}"

def test_new_points():
    """Other points (different at every test run), checked with statistics.correlation and linear_regression."""
    rnd = _random.Random(SEED)
    x = [rnd.uniform(100, 5000) for _ in range(30)]
    y = [3 + 0.02 * v + rnd.gauss(0, 15) for v in x]
    got = fit(x, y); lr = _st.linear_regression(x, y)
    assert _close(float(got["r"]), _st.correlation(x, y)) and _close(float(got["slope"]), lr.slope) and _close(float(got["intercept"]), lr.intercept, abs_=1e-7)
`,
      wrong: [
        `from scipy import stats\n\ndef fit(x, y):\n    r = stats.linregress(y, x)\n    return {"r": float(r.rvalue), "slope": float(r.slope), "intercept": float(r.intercept)}\n`,
      ],
      hints: ["stats.linregress(x, y): x first (the predictor), y second.", "The result has .rvalue, .slope and .intercept.", "Swapping x and y gives the same r but another line."],
      docs: [["Correlation is not causation", "Season, budget rules (spend follows demand) or self-selection can create the link. Only a randomised test (or a carefully designed study) measures an effect."], ["Dependent weeks", "Weekly figures of the same campaign move together (trend, season, carry-over). Treating them as independent overstates the precision of the slope."]],
      takeaway: "r = 0.88 describes these weeks; it does not tell what the next euro will bring.",
      skill: "python.statistical-tests-in-python.write",
      objectives: { test_search: "python.descriptive-statistics-in-python.write" },
    },
    {
      id: "py4.interval-chart",
      version: 1,
      kind: "program",
      requires: ["matplotlib", "scipy"],
      timeoutMs: 40000,
      title: "Chart the effects with their intervals",
      mobile: ["py-11"],
      summit: ["exp.business", "mission.exp"],
      concepts: ["charts-with-matplotlib", "statistical-tests-in-python"],
      goal: "Plot each experiment's lift with its interval, on an axis that shows zero.",
      instructions: [
        "ab_test() from py4.ab-test is given. Draw, for E1, E2 and E4 of the Brightleaf dossier, the absolute lift in percentage points as a point with its Newcombe interval as an error bar (ax.errorbar), one row per experiment.",
        "Draw a vertical line at zero (ax.axvline(0)), label the axis with its unit (points) and give the chart a title. An interval that crosses zero is visible at a glance.",
      ],
      starter: `import math
import matplotlib.pyplot as plt
from scipy import stats


def wilson(k, n):
    ci = stats.binomtest(k, n).proportion_ci(method="wilson")
    return ci.low, ci.high


def ab_test(k1, n1, k2, n2):
    p1, p2 = k1 / n1, k2 / n2
    pooled = (k1 + k2) / (n1 + n2)
    z = (p2 - p1) / math.sqrt(pooled * (1 - pooled) * (1 / n1 + 1 / n2))
    l1, u1 = wilson(k1, n1); l2, u2 = wilson(k2, n2); d = p2 - p1
    return {"abs": d, "z": z, "ci": (d - math.sqrt((p2 - l2) ** 2 + (u1 - p1) ** 2), d + math.sqrt((u2 - p2) ** 2 + (p1 - l1) ** 2))}


DOSSIER = {"E1": (9600, 400000, 10080, 400000), "E2": (48, 1500, 63, 1500), "E4": (2100, 60000, 2400, 60000)}
results = {k: ab_test(*v) for k, v in DOSSIER.items()}

# Your chart: one row per experiment, lift in points with its interval, zero visible.
`,
      solution: `import math
import matplotlib.pyplot as plt
from scipy import stats


def wilson(k, n):
    ci = stats.binomtest(k, n).proportion_ci(method="wilson")
    return ci.low, ci.high


def ab_test(k1, n1, k2, n2):
    p1, p2 = k1 / n1, k2 / n2
    pooled = (k1 + k2) / (n1 + n2)
    z = (p2 - p1) / math.sqrt(pooled * (1 - pooled) * (1 / n1 + 1 / n2))
    l1, u1 = wilson(k1, n1); l2, u2 = wilson(k2, n2); d = p2 - p1
    return {"abs": d, "z": z, "ci": (d - math.sqrt((p2 - l2) ** 2 + (u1 - p1) ** 2), d + math.sqrt((u2 - p2) ** 2 + (p1 - l1) ** 2))}


DOSSIER = {"E1": (9600, 400000, 10080, 400000), "E2": (48, 1500, 63, 1500), "E4": (2100, 60000, 2400, 60000)}
results = {k: ab_test(*v) for k, v in DOSSIER.items()}

names = list(results)
lift = [100 * results[k]["abs"] for k in names]
low = [100 * (results[k]["abs"] - results[k]["ci"][0]) for k in names]
high = [100 * (results[k]["ci"][1] - results[k]["abs"]) for k in names]
fig, ax = plt.subplots(figsize=(6, 2.8))
ax.errorbar(lift, range(len(names)), xerr=[low, high], fmt="o", capsize=4)
ax.set_yticks(range(len(names)), names)
ax.axvline(0, color="grey", linewidth=1)
ax.set_xlabel("Absolute lift (percentage points), 95% Newcombe interval")
ax.set_title("Brightleaf experiments: effect and uncertainty")
fig.tight_layout()
`,
      tests: `SUMMIT = ${PY(Object.fromEntries(["E1", "E2", "E4"].map((k) => [k, X.summit[k]])))}

def _ax():
    import matplotlib.pyplot as _plt
    nums = _plt.get_fignums()
    assert nums, "no figure: draw with ax.errorbar"
    return _plt.figure(nums[-1]).axes[0]

def test_points_and_intervals():
    """One point per experiment at its lift (points), with error bars reaching the Newcombe bounds."""
    from matplotlib.container import ErrorbarContainer
    ax = _ax()
    bars = [c for c in ax.containers if isinstance(c, ErrorbarContainer)]
    assert bars, "no error bars: use ax.errorbar(..., xerr=...)"
    xs = sorted(round(float(v), 4) for c in bars for v in c.lines[0].get_xdata())
    assert xs == sorted(round(100 * SUMMIT[k]["abs"], 4) for k in SUMMIT), f"points at {xs}"
    ends = sorted(round(float(v), 4) for c in bars for coll in c.lines[2] for seg in coll.get_segments() for v in (seg[0][0], seg[1][0]))
    want = sorted(round(100 * b, 4) for k in SUMMIT for b in SUMMIT[k]["ci"])
    assert ends == want, f"error bars reach {ends}, expected {want}"

def test_zero_and_labels():
    """Zero is drawn and inside the axis; the axis names its unit; the chart has a title."""
    ax = _ax()
    lo, hi = ax.get_xlim()
    assert lo <= 0 <= hi, "zero must be visible"
    assert any(list(l.get_xdata()) == [0, 0] for l in ax.lines), "draw a vertical line at zero: ax.axvline(0)"
    assert "point" in ax.get_xlabel().lower() and ax.get_title().strip(), (ax.get_xlabel(), ax.get_title())
`,
      wrong: [
        `import matplotlib.pyplot as plt\nlift = [0.12, 1.0, 0.5]\nfig, ax = plt.subplots()\nax.bar(["E1", "E2", "E4"], lift)\nax.set_title("Lifts")\nax.set_ylabel("points")\n`,
      ],
      hints: ["ax.errorbar(x, y, xerr=[left, right], fmt=\"o\") draws points with horizontal error bars; left/right are distances from the point.", "Multiply by 100 to show percentage points.", "ax.axvline(0) draws the zero line."],
      docs: [["Show the interval, not just the point", "The point says what was observed; the interval says what is plausible. Executives read the bar crossing zero faster than a p-value."]],
      takeaway: "E2's bar crosses zero and reaches far: promising, inconclusive — visible without a single p-value.",
      skill: "python.charts-with-matplotlib.write",
      objectives: { test_points_and_intervals: "python.statistical-tests-in-python.write" },
    },
    {
      id: "py4.read-stats",
      version: 1,
      kind: "questions",
      title: "Read statistics like a professional",
      mobile: [],
      summit: ["stat.spread", "stat.standard-error", "exp.business", "exp.srm", "stat.correlation"],
      concepts: ["statistical-tests-in-python", "descriptive-statistics-in-python"],
      goal: "Choose the right method and say what a result does — and does not — show.",
      instructions: ["Answer from what you computed in this module."],
      questions: [
        { id: "q_var", prompt: "You have all 1,149 orders of the quarter and want their spread for this quarter only. Which variance?", options: ["Population variance (÷ N): these orders ARE the population you describe", "Sample variance (÷ n − 1): always", "Neither: use the standard error", "The median absolute deviation"], answer: 0, explain: "Describing a complete set: ÷ N. Using these orders to estimate a larger, ongoing population (future orders): ÷ (n − 1). The question decides, not the tool.", skill: "python.descriptive-statistics-in-python.interpret" },
        { id: "q_se", prompt: "With four times more orders, what happens?", options: ["The SD of order values halves", "The standard error of the mean basket roughly halves; the SD stays about the same", "Both halve", "Neither changes"], answer: 1, explain: "SE = SD / √n. The spread of baskets is a property of customers; the precision of the mean improves with data.", skill: "python.descriptive-statistics-in-python.interpret" },
        { id: "q_e1", prompt: `E1 is very significant (p ≈ ${X.summit.E1.p.toFixed(4)}). What follows?`, options: ["Deploy: significance means it pays", "The lift is unlikely to be zero; whether it pays depends on its size and cost — E1's whole interval stays below the licence cost", "The effect is large", "There is a 99.95% chance the engine works"], answer: 1, explain: "Statistical significance is about chance, not value. The Finance Lab's dossier: even E1's optimistic bound does not pay the licence. And a p-value is never the probability that H0 is true.", skill: "python.statistical-tests-in-python.interpret" },
        { id: "q_banner", prompt: `banner.csv: p ≈ ${X.banner.test.p.toFixed(3)} for conversion, but the split is ${X.banner.test.n1} vs ${X.banner.test.n2} (planned 50/50). Your reading?`, options: ["Significant at 5%: ship B", "No reading: the sample ratio mismatch means groups are not comparable; find and fix the cause, then rerun", "Reweight the groups to 50/50 and keep the p-value", "Drop users from B until the split is even"], answer: 1, explain: "An SRM means something filtered users unevenly (here a redirect lost control users). No reweighting repairs an unknown selection.", skill: "python.statistical-tests-in-python.interpret" },
        { id: "q_channels", prompt: "Email baskets are larger than Social's (Welch p < 0.001). What can you write?", options: ["Moving budget to Email will raise basket sizes", "Email customers place larger baskets; the channels reach different customers, so this is a description, not an effect of the channel", "Social lowers basket sizes", "The test proves Email is better"], answer: 1, explain: "Channels were not randomised: Email reaches existing, loyal customers. To measure an effect, test it (randomised holdout or A/B).", skill: "python.statistical-tests-in-python.interpret" },
        { id: "q_weeks", prompt: "You run a t-test on 13 weekly CPAs of one campaign vs another, treating the 26 weeks as independent. The risk?", options: ["None: weeks are separate", "Weeks of one campaign are correlated (trend, season, carry-over): the test overstates precision and finds “significance” too easily", "The test is too conservative", "t-tests need at least 100 points"], answer: 1, explain: "Time series values depend on their neighbours. Use methods for dependent data (block bootstrap, models with time) or compare in a designed experiment.", skill: "python.statistical-tests-in-python.interpret" },
        { id: "q_paired", prompt: "Two prompts answered the same 400 questions. Which analysis?", options: ["A two-proportion z-test on the accuracies", "A paired method (McNemar, paired bootstrap): the same items, so differences between questions cancel", "A chi-square test of the split", "Welch's t-test"], answer: 1, explain: "Paired design → paired method. Treating it as independent groups wastes precision (p 0.26 instead of 0.009 here); treating independent groups as paired would simply be wrong.", skill: "python.statistical-tests-in-python.interpret" },
        { id: "q_boot", prompt: "When is the percentile bootstrap a poor choice?", options: ["For a median with 300 orders", "For a handful of points, dependent rows, or extreme statistics like the maximum", "Whenever a formula exists", "Never: it has no assumptions"], answer: 1, explain: "The bootstrap assumes the sample stands for the population and that rows are independent; it struggles with tiny samples and edge statistics.", skill: "python.descriptive-statistics-in-python.interpret" },
      ],
      hints: ["Who were these numbers drawn from, and how?", "Is it about chance, or about value?", "Was anything randomised?"],
      docs: [["Statistical vs economic significance", "A tiny effect can be certain and worthless; a valuable effect can be uncertain. Report both the interval and its money."]],
      takeaway: "The method follows the design; the decision follows the interval and its value.",
    },
  ],
};
