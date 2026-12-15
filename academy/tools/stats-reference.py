"""Reference values for academy/stats/num.mjs, computed independently with
SciPy and NumPy. Run once by a developer (python3 tools/stats-reference.py);
the JSON output is committed, so CI needs no Python statistics library.
SciPy 1.18.1 and NumPy 2.5.3 were used for the committed file."""
import json, sys
import numpy as np
from scipy import stats

out = {"generator": f"scipy {__import__('scipy').__version__}, numpy {np.__version__}"}
zs = [-8, -6, -4.5, -3.2, -3, -2.5758, -1.96, -1.6449, -1, -0.5, 0, 0.3, 1, 1.2816, 1.96, 2.33, 3, 4, 5.5]
out["normalCdf"] = [[z, stats.norm.cdf(z)] for z in zs]
ps = [1e-10, 1e-6, 0.001, 0.01, 0.0249, 0.025, 0.05, 0.1, 0.2, 0.5, 0.8, 0.9, 0.95, 0.975, 0.9751, 0.99, 0.995, 0.999, 1 - 1e-6]
out["normalInv"] = [[p, stats.norm.ppf(p)] for p in ps]
cases = [(3, 10, 0.2), (0, 20, 0.05), (7, 40, 0.1), (50, 100, 0.5), (1, 5, 0.9), (12, 200, 0.03), (180, 200, 0.92)]
out["binomPmf"] = [[k, n, p, stats.binom.pmf(k, n, p)] for k, n, p in cases]
out["binomCdf"] = [[k, n, p, stats.binom.cdf(k, n, p)] for k, n, p in cases]
data = [[12, 15, 15, 18, 22, 25, 31, 120], [1, 2, 3, 4], [3.2, 1.5, 9.9, 4.4, 4.4, 2.0, 7.7], list(range(1, 12))]
out["describe"] = [
    {
        "data": d,
        "mean": float(np.mean(d)),
        "median": float(np.median(d)),
        "q1": float(np.percentile(d, 25)),  # NumPy default = linear ("type 7")
        "q3": float(np.percentile(d, 75)),
        "p90": float(np.percentile(d, 90)),
        "varPop": float(np.var(d)),
        "varSample": float(np.var(d, ddof=1)),
    }
    for d in data
]
xs, ys = [1, 2, 3, 4, 5, 6], [2.1, 3.9, 6.2, 7.8, 10.1, 12.2]
out["pearson"] = [[xs, ys, stats.pearsonr(xs, ys).statistic], [[3, 1, 4, 1, 5, 9, 2], [2, 7, 1, 8, 2, 8, 1], stats.pearsonr([3, 1, 4, 1, 5, 9, 2], [2, 7, 1, 8, 2, 8, 1]).statistic]]
from scipy.stats import binomtest
out["wilson"] = []
for k, n in [(8, 40), (0, 25), (3, 12), (120, 1000), (49, 50)]:
    ci = binomtest(k, n).proportion_ci(confidence_level=0.95, method="wilson")
    out["wilson"].append([k, n, ci.low, ci.high])
# ---- Summit phase 4, slice 2: chapter 7 methods and large-n checks ----
from scipy.special import gammaln
out["logGamma"] = [[x, float(gammaln(x))] for x in [0.1, 0.5, 1, 1.5, 7.25, 30, 300.5, 1e5, 2.5e6]]
big = [(50000, 100000, 0.5), (1020, 10000, 0.1), (60, 100, 0.99), (3, 200000, 0.00002)]
out["binomBig"] = [[k, n, p, float(stats.binom.pmf(k, n, p)), float(stats.binom.cdf(k, n, p))] for k, n, p in big]
tables = [(3, 10, 9, 11), (0, 12, 5, 13), (12, 400, 25, 410), (1, 3, 3, 3), (7, 20, 7, 20), (45, 1000, 60, 1000)]
out["fisher"] = []
for k1, n1, k2, n2 in tables:
    t = [[k1, n1 - k1], [k2, n2 - k2]]
    out["fisher"].append([k1, n1, k2, n2, float(stats.fisher_exact(t).pvalue), float(stats.fisher_exact(t, alternative="less").pvalue)])
# z-test written out from scratch with scipy's normal (independent of the JS code)
import math
def ztest(k1, n1, k2, n2):
    p1, p2, pp = k1 / n1, k2 / n2, (k1 + k2) / (n1 + n2)
    se = math.sqrt(pp * (1 - pp) * (1 / n1 + 1 / n2))
    z = (p2 - p1) / se
    return z, float(2 * stats.norm.sf(abs(z)))
out["ztest"] = [[k1, n1, k2, n2, *ztest(k1, n1, k2, n2)] for k1, n1, k2, n2 in [(200, 5000, 245, 5000), (30, 1000, 31, 1000), (500, 10000, 430, 9800), (12, 400, 25, 410)]]
def newcombe(k1, n1, k2, n2):
    a = binomtest(k1, n1).proportion_ci(method="wilson"); b = binomtest(k2, n2).proportion_ci(method="wilson")
    p1, p2 = k1 / n1, k2 / n2; d = p2 - p1
    return d - math.sqrt((p2 - b.low) ** 2 + (a.high - p1) ** 2), d + math.sqrt((b.high - p2) ** 2 + (p1 - a.low) ** 2)
out["newcombe"] = [[k1, n1, k2, n2, *newcombe(k1, n1, k2, n2)] for k1, n1, k2, n2 in [(48, 80, 56, 70), (200, 5000, 245, 5000), (0, 10, 0, 20), (5, 56, 0, 29)]]
out["srm"] = [[a, b, float(stats.chisquare([a, b]).pvalue)] for a, b in [(5000, 5000), (5120, 4880), (50600, 49400), (1003, 997)]]
def power(p1, p2, n, alpha=0.05):
    za = stats.norm.ppf(1 - alpha / 2); pb = (p1 + p2) / 2
    s0 = math.sqrt(2 * pb * (1 - pb) / n); s1 = math.sqrt((p1 * (1 - p1) + p2 * (1 - p2)) / n); d = abs(p2 - p1)
    return float(stats.norm.cdf((d - za * s0) / s1) + stats.norm.cdf((-d - za * s0) / s1))
out["power"] = [[p1, p2, n, power(p1, p2, n)] for p1, p2, n in [(0.1, 0.12, 3841), (0.05, 0.055, 10000), (0.03, 0.036, 20000), (0.2, 0.3, 300)]]
# Simulated power with numpy (independent RNG): 20,000 tests at 10% → 12%, n = 3,841.
rng = np.random.default_rng(20261215)
a = rng.binomial(3841, 0.10, 20000); b = rng.binomial(3841, 0.12, 20000)
pp = (a + b) / 7682; se = np.sqrt(pp * (1 - pp) * 2 / 3841); z = (b - a) / 3841 / se
out["powerSim"] = [0.1, 0.12, 3841, float(np.mean(np.abs(z) > stats.norm.ppf(0.975)))]
# ---- Summit phase 5: regression ----
regs = [([1, 2, 3, 4, 5, 6], [12.1, 13.9, 16.2, 17.8, 20.1, 22.2]), ([5, 8, 12, 15, 20, 26, 30], [40, 52, 61, 75, 88, 101, 104]), ([10, 20, 30, 40], [7, 3, 9, 1])]
out["regression"] = []
for x, y in regs:
    lr = stats.linregress(x, y)
    out["regression"].append([x, y, float(lr.slope), float(lr.intercept), float(lr.rvalue ** 2)])
json.dump(out, open(sys.argv[1] if len(sys.argv) > 1 else "academy/tests/fixtures/stats-reference.json", "w"), indent=1)
