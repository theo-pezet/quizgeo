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
json.dump(out, open(sys.argv[1] if len(sys.argv) > 1 else "academy/tests/fixtures/stats-reference.json", "w"), indent=1)
