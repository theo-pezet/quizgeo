// matplotlib and SciPy: the usual slips of a first chart and a first test.
// Python proposes the nearest name it knows, which is often wrong here: for
// ax.ylabel it says “clabel”. The line that failed tells more.
import { oneSlip } from "./sql-slips.mjs";

const DRAW = "annotate axhline axvline bar barh boxplot errorbar fill_between hist legend pie plot scatter set_title set_xlabel set_xlim set_ylabel set_ylim text".split(" ");
const OPTIONS = "alpha color edgecolor facecolor fontsize height label linestyle linewidth marker width".split(" ");
const COLORS = "beige black blue brown coral crimson cyan darkblue darkgreen darkorange darkred firebrick forestgreen gold gray green grey lightblue lightgray lightgreen lightgrey magenta navy orange pink purple red royalblue salmon silver skyblue steelblue teal tomato white yellow".split(" ");
const STATS = "binom binomtest bootstrap chi2_contingency chisquare fisher_exact kstest levene linregress mannwhitneyu norm pearsonr poisson sem shapiro spearmanr ttest_1samp ttest_ind ttest_rel wilcoxon zscore".split(" ");
const AXIS = /^(title|xlabel|ylabel|xlim|ylim|xticks|yticks|xscale|yscale)$/;

export function chartSlip(type, message, code, source = "") {
  let m;
  if (type === "ModuleNotFoundError") {
    if (/^No module named 'matplotlib\.\w+'/.test(message)) return "Write the line this way: import matplotlib.pyplot as plt";
    if (/^No module named 'scipy\.\w+'/.test(message)) return "Write the line this way: from scipy import stats";
    if (/^No module named 'spicy'/.test(message)) return "Did you mean scipy?";
    return null;
  }
  const charts = /^\s*(?:import|from) matplotlib\b/m.test(source) || /\.plot\b/.test(source);
  const scipy = /^\s*(?:import|from) scipy\b/m.test(source);

  if (type === "NameError" && (m = /^name '(\w+)' is not defined/.exec(message))) {
    const name = m[1];
    const used = /(?:^|[^\w.])stats\.(\w+)/.exec(code)?.[1];
    if (name === "stats" && (scipy || STATS.includes(used) || used === "t")) return "Add this line at the top of the file: from scipy import stats";
    if (scipy && STATS.includes(name) && new RegExp(`(?:^|[^\\w.])${name}[.(]`).test(code)) return `${name} belongs to scipy.stats: write stats.${name}.`;
    if (charts && COLORS.includes(name)) return `The name of a color goes between quotes: "${name}".`;
  }

  if (charts && type === "TypeError") {
    if (/^cannot unpack non-iterable Axes object/.test(message) && /\.subplot\(/.test(code)) return "The s is missing: write plt.subplots(), which gives fig and ax.";
    if (/^'Text' object is not callable/.test(message) && (m = /(\w+)\.title\(/.exec(code))) return `Write ${m[1]}.set_title(…). ${m[1]}.title is the title that is already there.`;
  }
  if (type === "AttributeError" && /^module 'matplotlib' has no attribute/.test(message)) return "The drawing functions are in pyplot. Write: import matplotlib.pyplot as plt";
  if (charts && type === "AttributeError") {
    if ((m = /^module 'matplotlib\.pyplot' has no attribute 'set_(\w+)'/.exec(message)) && AXIS.test(m[1])) return `set_${m[1]} belongs to ax: write ax.set_${m[1]}(…). On plt, it is plt.${m[1]}(…).`;
    if ((m = /^'Axes' object has no attribute '(\w+)'/.exec(message)) && AXIS.test(m[1])) return `Add set_ before the name: ${/(\w+)\.\w+\s*\(/.exec(code)?.[1] ?? "ax"}.set_${m[1]}(…).`;
    if ((m = /^'tuple' object has no attribute '(\w+)'/.exec(message)) && DRAW.includes(m[1]) && /^\s*\w+\s*=\s*plt\.subplots\(/m.test(source)) return "plt.subplots() gives two things, the figure and the chart. Write: fig, ax = plt.subplots()";
    if ((m = /^'Figure' object has no attribute '(\w+)'/.exec(message)) && DRAW.includes(m[1])) return /^\s*ax\w*\s*,\s*fig\w*\s*=/m.test(source) ? "The figure comes first. Write: fig, ax = plt.subplots()" : `This is the whole figure. Draw on the chart: ax.${m[1]}(…).`;
    if ((m = /^\w+\.set\(\) got an unexpected keyword argument '(\w+)'/.exec(message))) {
      const name = m[1];
      if (name === "figsize" && /\.subplot\(/.test(code)) return "The s is missing: write plt.subplots(figsize=…).";
      if (name === "colour") return "The option has the American spelling: color=";
      const near = OPTIONS.filter((option) => oneSlip(name, option));
      return near.length === 1 ? `Did you mean ${near[0]}=?` : `This drawing has no option named ${name}. Check its spelling.`;
    }
  }
  if (charts && type === "ValueError") {
    if (/^(?:shape mismatch: objects cannot be broadcast|x and y must (?:have same first dimension|be the same size))/.test(message)) return "The two lists do not have the same length: each point or bar needs one value in both. Print len() of each.";
    if (/(?:must be a valid color|is not a valid value for (?:\w*color|c)\b|^Invalid RGBA argument)/.test(message)) return "This name of a color is not known. Check its spelling: \"steelblue\", \"firebrick\" and \"lightgrey\" exist.";
  }

  if (scipy && type === "AttributeError") {
    if ((m = /^module 'scipy\.stats' has no attribute '(ppf|cdf|pdf|pmf|sf|rvs)'/.exec(message))) return `${m[1]} belongs to one distribution: write stats.norm.${m[1]}(…), for example.`;
    if (/^'\w+_gen' object has no attribute/.test(message)) return "This distribution has cdf, sf, pdf and ppf. Which one do you need?";
    if (/^module 'scipy\.stats' has no attribute 'lin(?:ear)?_?reg/.test(message) && !/Did you mean/.test(message)) return "The straight line of SciPy is stats.linregress(x, y).";
    if (/^'TtestResult' object has no attribute '\w*(?:ci|conf|interval)\w*'/.test(message)) return "The interval of this test is .confidence_interval(…).";
    if (/^'BinomTestResult' object has no attribute '\w*(?:ci|conf|interval)\w*'/.test(message)) return "The interval of this test is .proportion_ci(…).";
  }
  if (scipy && type === "TypeError") {
    if (/object is not callable$/.test(message) && (m = /\.(pvalue|statistic|slope|intercept|rvalue|stderr|df)\(\s*\)/.exec(code))) return `.${m[1]} is a value, not a function. Remove the ( ) after it.`;
    if ((m = /unexpected keyword argument '(equal_\w+|equalvar|confidence|level)'/.exec(message))) return `Did you mean ${m[1].startsWith("equal") ? "equal_var" : "confidence_level"}=?`;
  }
  return null;
}
