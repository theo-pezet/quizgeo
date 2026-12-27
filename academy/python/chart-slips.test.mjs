// The messages are the real ones of matplotlib 3.11 and SciPy 1.18, taken on
// the right solutions of the sixteen exercises that use them, one slip each.
import assert from "node:assert/strict";
import test from "node:test";
import { explain, explainCheck } from "./errors.mjs";

const CHART = "import matplotlib.pyplot as plt\n", TEST = "from scipy import stats\n";
const advice = (head, line, error, before = "") => {
  const source = head + before + line + "\n", at = source.split("\n").length - 1;
  return explain(`Traceback (most recent call last):\n  File "main.py", line ${at}, in <module>\n    ${line.trim()}\n${error}\n`, source).fix;
};
const NEAR = (kind, name, near) => `AttributeError: ${kind} has no attribute '${name}'. Did you mean: '${near}'?`;
const CASES = [
  [CHART, 'ax.ylabel("Sales")', NEAR("'Axes' object", "ylabel", "clabel"), /ax\.set_ylabel\(/],
  [CHART, "ax.ylim(0, 100)", NEAR("'Axes' object", "ylim", "relim"), /ax\.set_ylim\(/],
  [CHART, "plot.xlabel('Day')", NEAR("'Axes' object", "xlabel", "clabel"), /plot\.set_xlabel\(/],
  [CHART, "plt.set_title('Sales')", NEAR("module 'matplotlib.pyplot'", "set_title", "suptitle"), /ax\.set_title.*plt\.title/],
  [CHART, "ax.title('Sales')", "TypeError: 'Text' object is not callable", /ax\.set_title/],
  [CHART, "fig, ax = plt.subplot()", "TypeError: cannot unpack non-iterable Axes object", /plt\.subplots/],
  [CHART, "ax.bar(names, sales)", "AttributeError: 'tuple' object has no attribute 'bar'", /fig, ax = plt\.subplots/, "ax = plt.subplots()\n"],
  [CHART, "ax.bar(names, sales)", "AttributeError: 'Figure' object has no attribute 'bar'", /figure comes first/, "ax, fig = plt.subplots()\n"],
  [CHART, "fig.bar(names, sales)", "AttributeError: 'Figure' object has no attribute 'bar'", /ax\.bar\(/, "fig, ax = plt.subplots()\n"],
  [CHART, "ax.plot(days, sales, lable='2026')", "AttributeError: Line2D.set() got an unexpected keyword argument 'lable'", /Did you mean label=/],
  [CHART, "ax.bar(names, sales, colour='red')", "AttributeError: Rectangle.set() got an unexpected keyword argument 'colour'", /color=/],
  [CHART, "ax.bar(names, sales, color=firebrick)", "NameError: name 'firebrick' is not defined", /"firebrick"/],
  [CHART, "ax.plot(days, sales)", "ValueError: x and y must have same first dimension, but have shapes (5,) and (4,)", /same length/],
  ["import matplotlib as plt\n", "fig, ax = plt.subplots()", "AttributeError: module 'matplotlib' has no attribute 'subplots'", /matplotlib\.pyplot as plt/],
  ["", "import matplotlib.pyplt as plt", "ModuleNotFoundError: No module named 'matplotlib.pyplt'", /matplotlib\.pyplot as plt/],
  ["", "p = stats.ttest_ind(a, b).pvalue", "NameError: name 'stats' is not defined", /from scipy import stats/],
  [TEST, "r = ttest_ind(a, b)", "NameError: name 'ttest_ind' is not defined", /stats\.ttest_ind/],
  [TEST, "p = r.pvalue()", "TypeError: 'numpy.float64' object is not callable", /\.pvalue is a value/],
  [TEST, "z = stats.t.pff(0.975, 9)", NEAR("'t_gen' object", "pff", "pdf"), /cdf, sf, pdf and ppf/],
  [TEST, "low = ci.low", "AttributeError: 'function' object has no attribute 'low'", /\( \) may be missing/],
  [TEST, "r = stats.ttest_ind(a, b, equal_variance=False)", "TypeError: ttest_ind() got an unexpected keyword argument 'equal_variance'", /equal_var=/],
];
for (const [head, line, error, expected, before] of CASES) test(line, () => assert.match(advice(head, line, error, before), expected));

test("a right suggestion of Python stays", () => {
  assert.match(advice(CHART, "ax.set_titel('Sales')", NEAR("'Axes' object", "set_titel", "set_title")), /Did you mean set_title\?/);
  assert.match(advice(TEST, "stats.binom_test(3, 9)", NEAR("module 'scipy.stats'", "binom_test", "binomtest")), /Did you mean binomtest\?/);
});

test("without matplotlib or SciPy, the same names keep the usual advice", () => {
  assert.doesNotMatch(advice("", "print(red)", "NameError: name 'red' is not defined"), /color/);
  assert.doesNotMatch(advice("", "print(stats)", "NameError: name 'stats' is not defined"), /scipy/);
  assert.doesNotMatch(advice("", "row.plot(1)", "AttributeError: 'tuple' object has no attribute 'plot'"), /subplots/);
});

test("a check that fails gives the same advice", () => {
  const code = `${CHART}fig, ax = plt.subplots()\nax.ylabel("Sales")\n`;
  assert.match(explainCheck("AttributeError: 'Axes' object has no attribute 'ylabel'. Did you mean: 'clabel'? (line 3 of your code)", code), /set_ylabel/);
});
