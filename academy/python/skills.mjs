// Python skills: python.<concept>.<facet>. Concepts come from
// curriculum/python.json; facets say WHAT was shown. A passing test shows
// only the skill its objective names — not every concept the exercise uses.
export const FACETS = Object.freeze({
  read: "Read and understand code",
  write: "Write code",
  debug: "Debug and repair",
  test: "Build tests",
  apply: "Apply in a project",
  interpret: "Interpret professionally",
});

const S = (concept, facet, label) => [`python.${concept}.${facet}`, { concept, facet, label }];
export const PYTHON_SKILLS = Object.freeze(Object.fromEntries([
  S("python-programs", "write", "Write a program that prints its result"),
  S("variables-and-types", "write", "Store values and convert types"),
  S("arithmetic-operators", "write", "Compute with operators, rounding and integer division"),
  S("conditionals", "write", "Write conditions, including their limits"),
  S("functions", "write", "Write functions that return values"),
  S("loops", "write", "Write loops that accumulate and stop"),
  S("lists", "write", "Build and filter lists"),
  S("lists", "debug", "Repair list errors (IndexError, empty lists)"),
  S("dictionaries", "write", "Aggregate with dictionaries"),
  S("dictionaries", "debug", "Repair dictionary errors (KeyError, missing keys)"),
  S("string-methods", "write", "Clean text with string methods"),
  S("string-methods", "debug", "Repair text handling (case, spaces)"),
  S("string-formatting", "write", "Format numbers in text"),
  S("urls-and-tracking-parameters", "write", "Parse and rebuild URLs and their parameters"),
  S("regular-expressions", "write", "Write regular expressions to find and validate"),
  S("csv-and-json-stdlib", "write", "Read and write CSV files"),
  S("data-validation", "write", "Validate input data and report problems"),
  S("exception-handling", "write", "Raise and handle exceptions"),
  S("reading-tracebacks", "read", "Read a traceback: line and error type"),
  S("reading-tracebacks", "debug", "Find the cause of an error and fix it"),
  S("reviewing-generated-code", "read", "Predict what AI-written code really does"),
  S("reviewing-generated-code", "debug", "Find and fix bugs in AI-written code"),
  S("testing-with-pytest", "test", "Write tests that catch real mistakes"),
  S("testing-with-pytest", "debug", "Change code without breaking existing behaviour (regression)"),
  S("pandas-reading-data", "write", "Load a file with pandas and inspect it before trusting it"),
  S("pandas-cleaning", "write", "Clean data with written, counted rules"),
  S("pandas-aggregating", "write", "Aggregate by group and compute ratios from totals"),
  S("pandas-aggregating", "interpret", "Interpret aggregated figures and their limits"),
  S("charts-with-matplotlib", "write", "Draw an honest chart (sorted, from zero, titled, with units)"),
  S("charts-with-matplotlib", "interpret", "Spot a misleading chart"),
  S("data-validation", "interpret", "Explain what was excluded from an analysis and why it matters"),
  S("descriptive-statistics-in-python", "write", "Describe data in code: centre, spread, quantiles, with stated conventions"),
  S("descriptive-statistics-in-python", "interpret", "Choose between sample and population, SD and SE, formula and bootstrap"),
  S("statistical-tests-in-python", "write", "Compute intervals and tests with SciPy, with the method the design calls for"),
  S("statistical-tests-in-python", "interpret", "Read a test: chance vs value, design vs method, association vs cause"),
  S("reproducible-analysis", "write", "Make an analysis reproducible (seeds, chronological splits)"),
  S("dates-and-times", "write", "Parse, validate and compute with dates, periods and time zones"),
  S("dates-and-times", "interpret", "Reason about local days, time zones and daylight saving"),
  S("time-series-in-pandas", "write", "Resample, roll and compare periods in pandas"),
  S("time-series-in-pandas", "debug", "Repair time-series code that turns gaps into zeros"),
  S("time-series-in-pandas", "interpret", "Read periods, gaps, seasonality and forecasts honestly"),
  S("debugging-and-logging", "write", "Log what a script does and skips"),
  S("automation-and-scheduling", "interpret", "Plan a script that runs by itself on a computer"),
  S("web-scraping", "write", "Parse saved HTML safely and extract observable facts"),
  S("web-scraping", "interpret", "Explain what a saved HTML snapshot can and cannot prove"),
  S("seo-technical-audit", "write", "Audit metadata, headings, links and duplicates on saved pages"),
  S("seo-technical-audit", "interpret", "Separate observable SEO issues from full-crawl or ranking claims"),
  S("http-requests", "write", "Handle statuses, JSON responses, pagination and bounded retries"),
  S("http-requests", "interpret", "Interpret retryable statuses, pagination loops and response evidence"),
  S("web-apis-and-secrets", "write", "Use injected transports, safe headers and bounded retry policies"),
  S("web-apis-and-secrets", "interpret", "Explain safe API-key handling and secret-free logs"),
  S("sql-from-python", "write", "Create SQLite schemas and query them with parameters"),
  S("sql-from-python", "interpret", "Explain joins, NULL aggregates and parameterised queries"),
  S("data-engineering-pipelines", "write", "Extract, validate, deduplicate, load and export data idempotently"),
  S("data-engineering-pipelines", "interpret", "Explain rejected rows, idempotent reruns and missing-value exports"),
]));

// Objectives of the Module 0 and 1 exercises (Module 2 declares its own):
// the default skill of an exercise's tests, and per-test exceptions.
export const OBJECTIVES = {
  "py0.ctr": { skill: "python.arithmetic-operators.write", objectives: { test_printed: "python.python-programs.write" } },
  "py0.text-to-numbers": { skill: "python.variables-and-types.write" },
  "py0.pacing": { skill: "python.arithmetic-operators.write" },
  "py0.roas-action": { skill: "python.conditionals.write" },
  "py0.conversion-rate": { skill: "python.functions.write", objectives: { test_no_visits: "python.conditionals.write" } },
  "py0.daily-spend": { skill: "python.loops.write" },
  "py0.losing": { skill: "python.lists.write" },
  "py0.runway": { skill: "python.loops.write", objectives: { test_no_burn: "python.conditionals.write" } },
  "py0.by-channel": { skill: "python.dictionaries.write" },
  "py0.split-budget": { skill: "python.arithmetic-operators.write", objectives: { test_simple: "python.dictionaries.write" } },
  "py0.report": { skill: "python.string-formatting.write", objectives: { test_no_conversions: "python.conditionals.write" } },
  "py0.channel-summary": { skill: "python.dictionaries.write", objectives: { test_no_conversions: "python.conditionals.write" } },
  "py1.campaign-name": { skill: "python.string-methods.write" },
  "py1.kpi-line": { skill: "python.string-formatting.write" },
  "py1.query-pairs": { skill: "python.string-methods.write" },
  "py1.urls": { skill: "python.urls-and-tracking-parameters.write" },
  "py1.regex": { skill: "python.regular-expressions.write" },
  "py1.csv-totals": { skill: "python.csv-and-json-stdlib.write" },
  "py1.utm-1": { skill: "python.regular-expressions.write", objectives: { test_is_utm_key: "python.string-methods.write" } },
  "py1.utm-2": { skill: "python.urls-and-tracking-parameters.write", objectives: { test_invalid: "python.exception-handling.write" } },
  "py1.utm-3": { skill: "python.urls-and-tracking-parameters.write" },
  "py1.utm-4": { skill: "python.urls-and-tracking-parameters.write" },
  "py1.utm-5": { skill: "python.csv-and-json-stdlib.write", objectives: { test_no_url_column: "python.data-validation.write" } },
  "py1.utm-6": { skill: "python.functions.write", objectives: { test_missing_file: "python.exception-handling.write" } },
};

// Which skill each expected test (or question) of an exercise shows.
export function objectivesOf(ex) {
  const o = OBJECTIVES[ex.id] ?? { skill: ex.skill, objectives: ex.objectives };
  const names = ex.kind === "questions" ? ex.questions.map((q) => q.id) : [...ex.tests.matchAll(/^def (test_\w+)\(/gm)].map((m) => m[1]);
  return Object.fromEntries(names.map((n) => [n, ex.kind === "questions" ? ex.questions.find((q) => q.id === n).skill : (o.objectives?.[n] ?? o.skill)]));
}
