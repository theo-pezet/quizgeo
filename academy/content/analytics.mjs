// Chapter 8 — Advanced Marketing Analytics (Summit phase 5). Reading and
// questioning models on small datasets; fitting real models belongs to the
// Python Workspace. Attribution is descriptive; only experiments measure
// incrementality. Chapter 9 — Executive Decision-Making.

const ex = (id, level, title, generator, skillOf) => ({ id, level, title, generator: { id: generator, version: 1 }, skillOf });
const q = (id, skill, question, options, explanation) => ({ id, skill, question, options, answer: 0, explanation });
const all = (keys, skill) => Object.fromEntries(keys.map((k) => [k, skill]));

export const ANALYTICS_LESSONS = [
  {
    id: "ana.attribution",
    chapter: "advanced",
    title: "Attribution modelling",
    minutes: 15,
    summary: "Sharing credit along customer journeys — a description, not a measure of impact.",
    prerequisites: ["exp.holdout"],
    explain: [
      "Attribution models share each conversion among the touchpoints that preceded it: last click (all to the final touch), first click, linear (equal shares), position-based (more to first and last), data-driven (rules learnt from paths).",
      "Every model is a rule for sharing credit. None measures what would have happened without a channel: a customer who searched the brand after seeing a TV ad and would have bought anyway still gives the click to brand search.",
      "Attribution is useful to describe journeys and to compare channels within a consistent rule. Budget decisions need incrementality: holdouts, geo tests, or models calibrated with them.",
      "Tracking gaps (cookies, devices, privacy choices) mean paths are incomplete: attribution sees only the observable part of the journey.",
    ],
    formula: { name: "Common rules", text: "Last click: 100% to the last touch     Linear: 1/k to each of k touches     Incremental share = incremental conversions ÷ attributed conversions" },
    example: {
      context: "Paths: Social → Search (200 conversions); Search (300); Social → Email → Search (100).",
      steps: ["Last click: Search gets 200 + 300 + 100 = 600", "Linear: Social gets 200 × 1/2 + 100 × 1/3 = 133.33", "Linear: Search gets 200 × 1/2 + 300 + 100 × 1/3 = 433.33"],
      answer: "Search 600 under last click, 433.33 under linear — two descriptions of the same journeys.",
    },
    mistakes: [
      { title: "“Data-driven attribution proves impact”", text: "It learns from observed paths, not from experiments; it still cannot see what would have happened otherwise." },
      { title: "Cutting the channel with the fewest last clicks", text: "Early touches (prospecting) rarely get last clicks but may create the demand." },
    ],
    checks: [
      q("last", "analytics.attribution.recall", "Last-click attribution gives each conversion to…", ["The final touchpoint before purchase", "The first touchpoint", "Every touchpoint equally"], "All credit to the last touch."),
      q("causal", "analytics.attribution.recall", "Which can measure a channel's incremental effect on its own?", ["A holdout or geo experiment", "Linear attribution", "Last-click attribution"], "Experiments compare with a counterfactual."),
      q("brand", "analytics.attribution.interpret", "Brand search has the most last clicks. Should it get the most budget?", ["Not on that basis: many of those buyers would have searched anyway; test its incrementality", "Yes", "No, cut it entirely"], "Attribution ≠ incrementality."),
      q("models", "analytics.attribution.interpret", "Two attribution models rank channels differently. What does that show?", ["That credit depends on the rule chosen; neither ranking measures impact", "That one model is broken", "That the data are wrong"], "Different rules, different stories."),
    ],
    exercises: [
      ex("attribution", 1, "Last click vs linear", "ana.attribution", { last: "analytics.attribution.apply", linear: "analytics.attribution.apply", choice: "analytics.attribution.interpret" }),
      ex("overcredit", 2, "Calibrate with experiments", "ana.overcredit", { r0: "analytics.attribution.apply", r1: "analytics.attribution.apply", r2: "analytics.attribution.apply", choice: "analytics.attribution.interpret" }),
    ],
    professional: "Present attribution with its rule named (“last click, 30-day window”) and, where available, the incremental share measured by experiments.",
  },
  {
    id: "ana.regression",
    chapter: "advanced",
    title: "Introduction to linear regression",
    minutes: 18,
    summary: "A line through the data: coefficients, predictions, residuals, R² — and its limits.",
    prerequisites: ["stat.correlation"],
    explain: [
      "Simple linear regression fits y = a + b·x by least squares: the line that minimises the sum of squared residuals (observed − predicted). The slope b = Σ(x − x̄)(y − ȳ) ÷ Σ(x − x̄)²; the line passes through (x̄, ȳ), so a = ȳ − b·x̄.",
      "The slope is the average change in y per unit of x in the data observed. Predictions are reliable only inside the range of x observed: outside it (extrapolation), nothing in the data supports the line.",
      "R² = 1 − Σ residuals² ÷ Σ(y − ȳ)² is the share of y's variation the line accounts for. A high R² says the line fits; it does not say x causes y.",
      "Confounders: if spend rises when demand is high (sales, seasons), the slope mixes the effect of spend with the effect of demand. Multivariate regression can adjust for measured confounders — never for unmeasured ones. Check residuals for patterns (curves, outliers) before trusting the line.",
    ],
    formula: { name: "Least squares", text: "b = Σ(x − x̄)(y − ȳ) ÷ Σ(x − x̄)²     a = ȳ − b·x̄     ŷ = a + b·x\nResidual = y − ŷ     R² = 1 − Σ(y − ŷ)² ÷ Σ(y − ȳ)²" },
    example: {
      context: "x̄ = 10, ȳ = 80, Σ(x − x̄)(y − ȳ) = 300, Σ(x − x̄)² = 100.",
      steps: ["b = 300 ÷ 100 = 3", "a = 80 − 3 × 10 = 50", "At x = 12: ŷ = 50 + 3 × 12 = 86"],
      answer: "ŷ = 50 + 3x; 86 at x = 12 — if 12 is inside the range observed.",
    },
    mistakes: [
      { title: "Extrapolating", text: "Doubling spend beyond anything tried assumes no saturation." },
      { title: "Reading the slope as an effect", text: "It is an association unless x varied for reasons unrelated to y." },
    ],
    demo: { type: "regression" },
    checks: [
      q("slope", "analytics.regression.recall", "In ŷ = a + b·x, the slope b is…", ["The average change in y per unit of x in the data", "The value of y when x = 0", "The share of variance explained"], "Change per unit."),
      q("r2", "analytics.regression.recall", "R² = 0.9 means…", ["The line accounts for 90% of the variation in y", "x causes 90% of y", "Predictions are 90% accurate"], "A fit measure, not causality."),
      q("extrap", "analytics.regression.interpret", "Spend ranged from €5k to €20k. Is a prediction at €80k reliable?", ["No: extrapolation far outside the data", "Yes, if R² is high", "Yes, the line continues"], "Stay within the observed range."),
      q("confound", "analytics.regression.interpret", "Spend was always raised before peak season. What does the slope mix?", ["The effect of spend and the effect of the season", "Nothing", "Only noise"], "A confounder."),
    ],
    exercises: [
      ex("regression", 1, "Fit and predict", "ana.regression", { b: "analytics.regression.apply", a: "analytics.regression.apply", pred: "analytics.regression.apply", choice: "analytics.regression.interpret" }),
      ex("r2", 2, "R², residuals, confounders", "ana.r2", { r2: "analytics.regression.apply", res: "analytics.regression.apply", choice: "analytics.regression.interpret" }),
    ],
    professional: "Show the scatter plot with the line, state the range of the data, and name the confounders you could not rule out.",
  },
  {
    id: "ana.mmm",
    chapter: "advanced",
    title: "Marketing mix modelling: the ideas",
    minutes: 16,
    summary: "Adstock, saturation, seasonality and collinearity — and why MMM results need calibration.",
    prerequisites: ["ana.regression", "bud.marginal"],
    explain: [
      "A marketing mix model (MMM) explains sales over time by base demand, seasonality, prices and promotions, and each channel's spend, transformed to reflect how advertising works.",
      "Adstock: advertising keeps working after it runs. A simple form: adstock_t = spend_t + λ·adstock_(t−1), with λ between 0 and 1 (carry-over). Saturation: each extra euro does less; e.g. response = max × x ÷ (x + half).",
      "Limits: channels often move together (collinearity), so the model cannot separate their effects; a few years of weekly data is a small sample for many parameters; results depend on modelling choices. MMM is correlational at heart: calibrate it with experiments (geo tests, holdouts) and treat its outputs as ranges.",
      "This lab teaches the ideas with small numbers. Building an MMM (Bayesian or regularised regression, with priors and diagnostics) belongs in the Python Workspace.",
    ],
    formula: { name: "Transformations", text: "Adstock: A_t = x_t + λ·A_(t−1)     Saturation: f(x) = max · x ÷ (x + half)" },
    example: {
      context: "Spend 20, 20, 0, 0 (€k); λ = 0.5.",
      steps: ["Week 1: 20", "Week 2: 20 + 0.5 × 20 = 30", "Week 3: 0 + 0.5 × 30 = 15", "Week 4: 0 + 0.5 × 15 = 7.5"],
      answer: "Advertising still “works” at half strength a week after it stops.",
    },
    mistakes: [
      { title: "Trusting one MMM run", text: "Different reasonable choices (λ, saturation, priors) can change channel ROI a lot." },
      { title: "Ignoring collinearity", text: "If TV and search always rise together, no model can tell which one worked." },
    ],
    demo: { type: "mmm" },
    checks: [
      q("adstock", "analytics.mmm.recall", "Adstock models…", ["The carry-over of advertising into later weeks", "Saturation", "Seasonality"], "Past advertising still works."),
      q("sat", "analytics.mmm.recall", "Saturation means…", ["Each extra euro brings less response", "Spend has no effect", "Response grows faster with spend"], "Diminishing returns."),
      q("collin", "analytics.mmm.interpret", "TV and search budgets always moved together. What can an MMM say about each one's effect?", ["Little: collinearity makes their effects hard to separate", "Exactly", "That TV caused everything"], "Separate variation is needed."),
      q("calib", "analytics.mmm.interpret", "How should MMM results be used for budgets?", ["As ranges, calibrated with experiments", "As exact ROIs", "Only for TV"], "Models are correlational."),
    ],
    exercises: [
      ex("adstock", 1, "Adstock", "ana.adstock", all(["w2", "w3", "w4"], "analytics.mmm.apply")),
      ex("saturation", 2, "Saturation", "ana.saturation", all(["y1", "y2", "marg"], "analytics.mmm.apply")),
    ],
    professional: "Ask an MMM vendor three questions: how was the model calibrated with experiments, how stable are the results across specifications, and what would change the recommendation?",
  },
  {
    id: "ana.geo",
    chapter: "advanced",
    title: "Geo experiments",
    minutes: 15,
    summary: "When users cannot be randomised: compare regions, with a reference period.",
    prerequisites: ["exp.holdout", "exp.design"],
    explain: [
      "Some media cannot target individuals (TV, radio, outdoor, some platforms). A geo experiment assigns regions to test and control, ideally at random among comparable regions.",
      "A reference period before the test checks that test and control regions moved together; during the test, the control shows what would have happened anyway. Expected test sales = test before × (control during ÷ control before); incremental = test during − expected.",
      "Before/after comparisons of the test regions alone mix the campaign with everything else that changed (season, prices, news).",
      "Limits: few units (regions), so randomisation balances less and uncertainty is large; contamination (people commuting, national media, online orders shipped across regions); regions that differ in trend. Match regions on history, and prefer many small regions to a few large ones.",
    ],
    formula: { name: "Geo lift (ratio adjustment)", text: "Expected test = test before × (control during ÷ control before)     Lift = test during ÷ expected − 1" },
    example: {
      context: "Test regions: 1,000 → 1,200 orders a week. Control regions: 2,000 → 2,200.",
      steps: ["Before/after in test: +20%", "Control trend: 2,200 ÷ 2,000 = 1.1", "Expected test: 1,000 × 1.1 = 1,100", "Lift: 1,200 ÷ 1,100 − 1 = 9.09%"],
      answer: "+9.09% attributable to the campaign, not +20%.",
    },
    mistakes: [
      { title: "Before/after only", text: "The season can explain the whole change." },
      { title: "Counting customers as the sample size", text: "The unit is the region: 10 regions are 10 observations." },
    ],
    checks: [
      q("when", "analytics.geo.recall", "Geo experiments are used when…", ["Individuals cannot be randomised (TV, radio, outdoor)", "Samples are huge", "Attribution is available"], "Regions become the unit."),
      q("ref", "analytics.geo.recall", "Why a reference period before the test?", ["To check test and control regions moved together", "To warm up the campaign", "To compute ROAS"], "Comparability."),
      q("contam", "analytics.geo.interpret", "Test and control cities are 20 km apart with heavy commuting. Risk?", ["Contamination: control residents see the campaign", "None", "Higher power"], "Spill-over shrinks the measured effect."),
      q("prepost", "analytics.geo.interpret", "Sales rose 15% in test regions during a December campaign. Conclusion?", ["Unknown until compared with control regions' December change", "The campaign worked: +15%", "December is irrelevant"], "Season mixes in."),
    ],
    exercises: [
      ex("geo", 1, "Measure a geo lift", "ana.geo", all(["naive", "expected", "lift"], "analytics.geo.apply")),
      ex("geo-design", 2, "Design a geo test", "ana.geo-design", { test: "analytics.geo.apply", orders: "analytics.geo.apply", choice: "analytics.geo.interpret" }),
    ],
    professional: "Agree the regions, the reference period and the analysis before the campaign starts — after it, every region choice looks like cherry-picking.",
  },
  {
    id: "ana.rfm",
    chapter: "advanced",
    title: "RFM segmentation",
    minutes: 13,
    summary: "Recency, frequency, monetary value: a simple way to rank customers and choose actions.",
    prerequisites: ["cust.cohorts"],
    explain: [
      "RFM scores each customer on Recency (how recently they bought), Frequency (how often) and Monetary value (how much), often in quintiles (1–5) or terciles (1–3).",
      "Segments come from combinations: recent and frequent buyers (active loyal), frequent but not recent (at risk), recent but one-time (new or occasional), neither (lapsed). Each suggests an action: reward and cross-sell, win back, nurture a second purchase, low-cost reactivation.",
      "RFM is descriptive and needs no model. Its limits: it ranks the past, not the future; cut-offs are arbitrary; and whether an action changes a segment's behaviour must be tested with a holdout inside the segment.",
    ],
    formula: { name: "RFM", text: "Score each dimension against cut-offs (or quantiles)     Segment = combination of scores     Action per segment, tested with a holdout" },
    example: {
      context: "Cut-offs: R ≤ 30 days → 3, ≤ 90 → 2, else 1; F ≥ 5 → 3, ≥ 2 → 2, else 1. A customer: 60 days, 6 orders.",
      steps: ["R: 60 days → 2", "F: 6 orders → 3", "F ≥ 2 but R below 3: at risk"],
      answer: "At risk: a frequent customer cooling down — a win-back candidate.",
    },
    mistakes: [
      { title: "Discounting the best customers", text: "Active loyal customers would often buy anyway: test before giving them margin." },
      { title: "Treating segments as fixed", text: "Customers move between segments every month; recompute regularly." },
    ],
    checks: [
      q("r", "analytics.rfm.recall", "In RFM, R measures…", ["How recently the customer bought", "Revenue", "Retention rate"], "Recency."),
      q("desc", "analytics.rfm.recall", "RFM is…", ["A descriptive ranking of past behaviour", "A causal model", "A forecast with error bars"], "No model involved."),
      q("risk", "analytics.rfm.interpret", "A segment of frequent buyers who have not bought for 4 months. Best first action?", ["A win-back campaign, tested with a holdout", "Ignore them", "Raise prices"], "At risk."),
      q("loyal", "analytics.rfm.interpret", "Why test a discount for the active loyal segment before rolling it out?", ["They may buy anyway: the discount could just give away margin", "They never respond", "RFM forbids it"], "Incrementality again."),
    ],
    exercises: [
      ex("rfm", 1, "Score a customer", "ana.rfm", { r: "analytics.rfm.apply", f: "analytics.rfm.apply", m: "analytics.rfm.apply", choice: "analytics.rfm.interpret" }),
      ex("rfm-value", 2, "Segments and a win-back case", "ana.rfm-value", all(["custShare", "revShare", "net"], "analytics.rfm.apply")),
    ],
    professional: "Keep RFM segments simple enough that the CRM team can explain each one in a sentence — and measure each action against a holdout.",
  },
  {
    id: "ana.forecast",
    chapter: "advanced",
    title: "Seasonality and forecasting",
    minutes: 16,
    summary: "Trend, season, baselines, and testing a forecast on the future, not the past.",
    prerequisites: ["bud.revenue-forecast", "ana.regression"],
    explain: [
      "Many marketing series combine a trend, a seasonal pattern (Christmas, summer) and noise. A forecast should reproduce the pattern without chasing the noise.",
      "Simple baselines are strong: naive (the last value), seasonal naive (the same period last year), a moving average. Any model must beat them on held-out data to justify its complexity.",
      "Evaluate in time order: train on data up to a date, test on the periods after it. Random splits leak the future into training (data leakage) and make models look better than they will be.",
      "Errors: MAE (average absolute error, in units), MAPE (average percentage error; undefined when actual values are 0, and unstable when they are small). Report the error of the baseline next to the model's.",
    ],
    formula: { name: "Baselines and errors", text: "Naive: ŷ_t = y_(last)     Seasonal naive: ŷ_t = y_(t − 12)\nMAE = mean |y − ŷ|     MAPE = mean |y − ŷ| ÷ y × 100" },
    example: {
      context: "Actual 100, 120, 150; forecast 110, 110, 135.",
      steps: ["Errors: 10, 10, 15 → MAE = 35 ÷ 3 = 11.67", "Percentage errors: 10%, 8.33%, 10% → MAPE = 9.44%"],
      answer: "MAE 11.67 orders; MAPE 9.44%.",
    },
    mistakes: [
      { title: "Random train/test split", text: "Leaks future information; split by time." },
      { title: "No baseline", text: "A 10% MAPE sounds good until seasonal naive gets 7%." },
    ],
    checks: [
      q("seasonal", "analytics.forecast.recall", "A seasonal naive forecast for next December is…", ["Last December's value", "Last month's value", "The yearly average"], "Same period last year."),
      q("split", "analytics.forecast.recall", "How should a forecast be tested?", ["Train on earlier periods, test on later ones", "Random split", "Test on the training data"], "Time order."),
      q("leak", "analytics.forecast.interpret", "A model uses “next week's promotion calendar” as an input, but the calendar is only finalised on Monday. Problem?", ["Leakage if the forecast is made before Monday", "None", "Higher accuracy is always good"], "Use only what is known at forecast time."),
      q("mape", "analytics.forecast.interpret", "Why can MAPE mislead on a product that sometimes sells 0 or 1 unit a day?", ["Percentage errors explode or are undefined near 0", "It is always fine", "It ignores errors"], "Use MAE there."),
    ],
    exercises: [
      ex("forecast", 1, "Beat the baselines", "ana.forecast", { naive: "analytics.forecast.apply", seasonal: "analytics.forecast.apply", choice: "analytics.forecast.interpret" }),
      ex("leakage", 2, "Errors and leakage", "ana.leakage", { mae: "analytics.forecast.apply", mape: "analytics.forecast.apply", choice: "analytics.forecast.interpret" }),
    ],
    professional: "Publish forecasts with their past error on held-out periods and a range, not just a number.",
  },
];

export const EXECUTIVE_LESSONS = [
  {
    id: "exec.dashboard",
    chapter: "executive",
    title: "Executive dashboards",
    minutes: 13,
    summary: "Few indicators, chosen from the objective, each able to change a decision.",
    prerequisites: ["bud.cash", "cust.ltv-cac"],
    explain: [
      "An executive dashboard answers: are we on track for the objective, and what needs a decision? Start from the objective, then pick three to five indicators that would change a decision, each with a target, a trend and an owner.",
      "Mix result indicators (contribution, cash runway) with leading indicators (CAC payback, repeat rate) that move earlier. Avoid vanity metrics (followers, sessions) unless they drive a decision.",
      "Every indicator needs a definition (what counts, over which period) and its uncertainty where relevant. Missing information is as important as the numbers shown: say what you do not know.",
    ],
    formula: { name: "Two indicators", text: "Cash runway = cash ÷ monthly cash burn     CAC payback = CAC ÷ monthly contribution per customer" },
    example: {
      context: "Cash €480,000, burn €60,000 a month; CAC €45, €9 of monthly contribution per customer.",
      steps: ["Runway: 480,000 ÷ 60,000 = 8 months", "Payback: 45 ÷ 9 = 5 months"],
      answer: "Eight months of cash; customers pay back in five (more with churn).",
    },
    mistakes: [
      { title: "Forty metrics on one page", text: "Nobody can act on all of them; most will be ignored." },
      { title: "No targets", text: "A number without a target cannot say whether to act." },
    ],
    checks: [
      q("start", "executive.dashboard.recall", "An executive dashboard should start from…", ["The objective and the decisions it informs", "All available data", "The tools' default reports"], "Objective first."),
      q("lead", "executive.dashboard.recall", "A leading indicator…", ["Moves before the result it predicts", "Is the final result", "Is always financial"], "Early signal."),
      q("vanity", "executive.dashboard.interpret", "The objective is cash survival. Which belongs on the dashboard?", ["Cash runway and monthly burn", "Social media followers", "Website sessions"], "Indicators tied to the objective."),
      q("missing", "executive.dashboard.interpret", "Revenue is up 25% and ad spend up 80%. What should you ask first?", ["What happened to contribution, and how much of the revenue was incremental", "Nothing: growth is good", "Who made the chart"], "Net of costs, caused by what."),
    ],
    exercises: [
      ex("kpi", 1, "Indicators for an objective", "exec.kpi", { runway: "executive.dashboard.apply", payback: "executive.dashboard.apply", choice: "executive.dashboard.interpret" }),
      ex("missing", 2, "What is missing?", "exec.missing", { rev: "executive.dashboard.apply", ads: "executive.dashboard.apply", ratio: "executive.dashboard.apply", choice: "executive.dashboard.interpret" }),
    ],
    professional: "Review the dashboard itself every quarter: drop indicators nobody acted on.",
  },
  {
    id: "exec.allocation",
    chapter: "executive",
    title: "Strategic budget allocation",
    minutes: 15,
    summary: "Growth, profit and cash: turning a trade-off into a decision with constraints.",
    prerequisites: ["exec.dashboard", "bud.allocation"],
    explain: [
      "At the top, budget choices trade growth (new customers), profitability (contribution, operating profit) and cash (what keeps the company alive). More acquisition today usually means less profit and cash this quarter and more contribution later.",
      "Make the trade-off explicit: state the objective, the hard constraints (a cash floor, a maximum loss), and compare plans on each. A constraint turns a debate into a decision: among plans that respect it, pick the best for the objective.",
      "Mind the horizon: a one-quarter view undervalues acquisition (future contribution) and a long-term view can ignore today's cash risk. Show both.",
    ],
    formula: { name: "Compare plans", text: "For each plan: customers, operating profit, cash at end     Keep plans meeting the constraints; choose the best for the objective" },
    example: {
      context: "Plan A: 3,000 customers, cash at end €80k. Plan B: 2,000 customers, €150k. Cash floor €100k.",
      steps: ["A breaks the floor (€80k < €100k)", "B respects it", "Choose B; revisit A if the floor can be financed"],
      answer: "B — unless the board finances the gap.",
    },
    mistakes: [
      { title: "Optimising one indicator", text: "Maximising customers can empty the bank; maximising profit can stop growth." },
      { title: "Hiding the constraint", text: "Decisions look arbitrary when the cash floor is not written down." },
    ],
    checks: [
      q("tradeoff", "executive.allocation.recall", "More acquisition spend this quarter usually means…", ["Lower profit and cash now, more contribution later", "Higher profit now", "No change"], "Growth costs now."),
      q("constraint", "executive.allocation.recall", "A hard constraint (e.g. a cash floor) is used to…", ["Exclude plans before choosing the best for the objective", "Rank plans", "Replace the objective"], "Feasibility first."),
      q("horizon", "executive.allocation.interpret", "A plan looks bad on this quarter's profit but brings many customers with fast payback. What should the board see?", ["Both the quarter and the multi-quarter view", "Only this quarter", "Only lifetime value"], "Show the horizon."),
      q("none", "executive.allocation.interpret", "No plan meets the cash floor. Next step?", ["Show the gap and the options: lower spend, financing, or a lower floor", "Pick the plan with most customers", "Hide the floor"], "Escalate the trade-off."),
    ],
    exercises: [
      ex("strategies", 1, "Growth, profit, cash", "exec.strategies", { ...all(["c0", "e0", "c1", "e1", "c2", "e2"], "executive.allocation.apply"), choice: "executive.allocation.interpret" }),
      ex("value-per-euro", 2, "Value per euro across channels", "bud.allocation-value", { a: "executive.allocation.apply", b: "executive.allocation.apply", choice: "executive.allocation.interpret" }),
    ],
    professional: "Bring the board two or three plans with their trade-offs, not one answer: the choice of constraint is theirs.",
  },
  {
    id: "exec.risk",
    chapter: "executive",
    title: "Risk and uncertainty",
    minutes: 15,
    summary: "Expected value, downside, scenario probabilities and the value of information.",
    prerequisites: ["exec.allocation", "bud.scenarios"],
    explain: [
      "Expected value (EV) weights outcomes by their probabilities. It is the average over many similar decisions — not what will happen once.",
      "When the downside could not be survived, the worst case comes first: a positive EV does not justify a bet that can sink the company. Hence risk limits (maximum loss) set before comparing EVs.",
      "Scenario probabilities are usually judgements. Show them, explain them, and show the result in each scenario, not only the weighted average.",
      "Information has a value: buying it (a test, a pilot, research) is worth it when it could change the decision and costs less than the expected improvement.",
    ],
    formula: { name: "Decisions under uncertainty", text: "EV = Σ p × outcome     Value of (perfect) information = EV deciding with it − best EV deciding now" },
    example: {
      context: "Launch: 50% chance of +€300k, 50% of −€200k; not launching: €0. A perfect test reveals the case.",
      steps: ["EV(launch) = 0.5 × 300 + 0.5 × (−200) = 50", "With information: launch only if good → 0.5 × 300 = 150", "Value of information: 150 − 50 = 100"],
      answer: "A test costing less than €100k is worth running (less for an imperfect test).",
    },
    mistakes: [
      { title: "EV for one-off existential bets", text: "The average is irrelevant if one bad draw ends the company." },
      { title: "False precision", text: "“37.4% chance of success” from a judgement call misleads; give ranges." },
    ],
    demo: { type: "risk" },
    checks: [
      q("ev", "executive.risk.recall", "Expected value is…", ["The probability-weighted average of outcomes", "The most likely outcome", "The best case"], "An average over repetitions."),
      q("voi", "executive.risk.recall", "Information is worth buying when…", ["It could change the decision and costs less than its expected improvement", "It is cheap", "The decision is easy"], "Value of information."),
      q("downside", "executive.risk.interpret", "Option A has a higher EV but a 10% chance of a loss the company cannot survive. Decision?", ["Reject or reduce A's downside first", "Take A: higher EV", "Ignore the 10%"], "Survival before averages."),
      q("probs", "executive.risk.interpret", "How to present judgement-based scenario probabilities?", ["As judgements, with reasons and the result in each scenario", "As facts", "Not at all"], "Transparency."),
    ],
    exercises: [
      ex("ev", 1, "Expected value and downside", "exec.ev", { ev: "executive.risk.apply", worst: "executive.risk.apply", choice: "executive.risk.interpret" }),
      ex("tree", 2, "A scenario tree", "exec.tree", { ev: "executive.risk.apply", pLoss: "executive.risk.apply", choice: "executive.risk.interpret" }),
      ex("voi", 3, "The value of information", "exec.voi", { now: "executive.risk.apply", info: "executive.risk.apply", choice: "executive.risk.interpret" }),
    ],
    professional: "For any big bet, write down the worst case you accept before looking at the expected value.",
  },
  {
    id: "exec.reporting",
    chapter: "executive",
    title: "Executive reporting",
    minutes: 13,
    summary: "Lead with the answer, show honest charts, state uncertainty, ask for a decision.",
    prerequisites: ["exec.risk"],
    explain: [
      "Structure: the answer first (result, main cause, decision requested), then the supporting evidence, then the details. Executives read the first line and decide whether to read on.",
      "Honest charts: bar axes start at zero; similar quantities share scales; uncertainty is shown (ranges, scenarios). A truncated axis can make a 3% change look like a doubling.",
      "Uncertainty in words: “between X and Y, most likely Z; we would change our view if…”. Separate facts, estimates and judgements.",
    ],
    formula: { name: "Report", text: "Headline = result + cause + decision requested     Variance = actual − plan (and % of plan)" },
    example: {
      context: "Plan €200,000, actual €186,000, mostly due to lower mobile conversion.",
      steps: ["Variance: −€14,000 = −7% of plan", "Headline: “Contribution 7% below plan, driven by mobile conversion; we propose fixing checkout and ask for a decision by Friday.”"],
      answer: "One sentence a director can act on.",
    },
    mistakes: [
      { title: "Methodology first", text: "Readers stop before reaching the answer." },
      { title: "Hiding bad news", text: "Below-plan results found late cost more trust than results reported early." },
    ],
    checks: [
      q("first", "executive.reporting.recall", "What comes first in an executive report?", ["The answer and the decision requested", "The methodology", "The data sources"], "Answer first."),
      q("axis", "executive.reporting.recall", "Bar charts should start their axis at…", ["Zero", "The smallest value", "Whatever looks best"], "Bars encode length."),
      q("bad", "executive.reporting.interpret", "Results are 10% below plan. Best approach?", ["Say so in the first line, with the cause and a proposed action", "Bury it on page 12", "Wait for next quarter"], "Early, clear, actionable."),
      q("uncert", "executive.reporting.interpret", "The forecast is uncertain. How to write it?", ["A range with the most likely value and what would change it", "A single precise number", "No forecast"], "Honest uncertainty."),
    ],
    exercises: [
      ex("headline", 1, "Write the headline", "exec.headline", { v: "executive.reporting.apply", vp: "executive.reporting.apply", choice: "executive.reporting.interpret" }),
      ex("chart", 2, "An honest chart", "exec.chart", { real: "executive.reporting.apply", looks: "executive.reporting.apply", choice: "executive.reporting.interpret" }),
    ],
    professional: "Ask a colleague to read only your first paragraph and tell you what decision you want. If they cannot, rewrite it.",
  },
  {
    id: "exec.decision",
    chapter: "executive",
    title: "Professional decision-making",
    minutes: 14,
    summary: "Judge decisions by their quality, not only their outcome — and learn from both.",
    prerequisites: ["exec.reporting"],
    explain: [
      "A decision's quality depends on what was known, the options considered, the reasoning, and the risk taken. Its outcome also depends on luck. Good decisions can turn out badly, and bad ones well.",
      "Judging by outcomes alone (“resulting”) teaches the wrong lessons: people learn to avoid good bets that may fail and to hide risky ones that happened to work.",
      "Practices that help: write the decision down before the outcome (options, expected result, risks, what would change your mind); review decisions after the fact against that record; separate the analysis of the decision from the analysis of the outcome.",
      "This chapter closes the Finance Lab: the mission “Run a quarter” applies it month by month.",
    ],
    formula: { name: "Decision record", text: "Context · options · expected value and downside · choice and reasons · what would change it · later: outcome and lessons" },
    example: {
      context: "A campaign had a 70% chance of +€200k and 30% of −€50k (survivable). It lost €50k.",
      steps: ["EV = 0.7 × 200 + 0.3 × (−50) = 125", "The loss was the expected 30% case, not proof of a bad decision"],
      answer: "A good decision with a bad outcome — review the information and reasoning, not just the result.",
    },
    mistakes: [
      { title: "Resulting", text: "Calling a decision bad because it lost money, or good because it made money." },
      { title: "Rewriting history", text: "After the outcome, everyone “knew it all along”: keep the written record." },
    ],
    checks: [
      q("quality", "executive.decision.recall", "Decision quality depends on…", ["Information, options, reasoning and risk taken at the time", "The outcome only", "Luck only"], "Process, not result."),
      q("record", "executive.decision.recall", "Why write decisions down before the outcome?", ["To review them later without hindsight bias", "For legal reasons only", "It is not useful"], "Hindsight rewrites memory."),
      q("luck", "executive.decision.interpret", "A risky, poorly analysed launch made a lot of money. Lesson?", ["The outcome was lucky; the process still needs fixing", "Repeat exactly", "Analysis is unnecessary"], "Do not learn from luck."),
      q("review", "executive.decision.interpret", "In a post-mortem, what should be separated?", ["The quality of the decision and the luck in the outcome", "Nothing", "Marketing and finance"], "Two analyses."),
    ],
    exercises: [
      ex("quality", 1, "Decision vs outcome", "exec.quality", { ev: "executive.decision.apply", choice: "executive.decision.interpret" }),
      ex("information", 2, "Decide now or learn first?", "exec.voi", { now: "executive.decision.apply", info: "executive.decision.apply", choice: "executive.decision.interpret" }),
    ],
    professional: "Keep a decision journal for every significant budget call. In a year, it will be the best training material you have.",
  },
];
