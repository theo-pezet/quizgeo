// Choices of the Finance Lab exercises, version 2. In version 1 the right
// answer was the longest one in almost every exercise. Version 2 is version 1
// with other wordings: same figures, same order, same right answer, same
// feedback. Only the texts below change.
//
// exercise id -> { text in version 1: text in version 2 }, or a function
// (options, expected) => options when the texts hold figures.
export const OPTIONS_V2 = {
  "math.headline": (options, expected) => {
    const [, points, relative] = options[expected].match(/^Up (\S+) percentage points, which is \+(\S+)%$/);
    return options.map((o, i) => (i === expected ? o : o === `Up ${points}%` ? `Up ${points}%, the same as ${points} percentage points` : o === `Up ${relative} percentage points` ? `Up ${relative} percentage points, which is +${points}%` : o));
  },
  "acq.cpc-cpa": { "€0": "€0, since no conversion was paid for" },
  "acq.double": {
    "The shop's accounts are wrong": "The shop's accounts miss some of the orders made online",
    "VAT is included in the accounts": "The shop's accounts include VAT, while ad platforms leave it out",
  },
  "acq.incremental": {
    "The attributed CPA: it is lower": "The attributed CPA: it counts every order the platform saw",
    "Neither: only CTR matters": "Neither: CTR shows sooner whether the ads work",
  },
  "cust.cohort-compare": {
    "The discount cohort: it has more returns in month 1": "The discount cohort: more of it returns in month 1",
    "No difference": "Neither: after a year, both cohorts end up at the same level",
  },
  "cust.ltv-contribution": {
    "The revenue LTV: it is larger": "The revenue LTV: it shows everything that customers spend",
    "Either: they are the same": "Either: the ratio to CAC is the same",
  },
  "cust.ltv-cac": {
    "Each euro of acquisition comes back as this many euros of contribution over 12 months, if the estimate holds": "Euros of contribution over 12 months per euro of acquisition, if the estimate holds",
    "The channel is guaranteed to be profitable": "Euros of profit per euro of acquisition, once every cost of the business is paid",
    "The customer will stay this many years": "Number of years that a customer stays before leaving for another shop, on average",
  },
  "cust.optimistic": {
    "Yes: the plan shows a good ratio": "Yes: the plan shows a good ratio, and a larger volume will improve retention",
    "Yes: CAC is low": "Yes: CAC is low, so each new customer is worth having",
  },
  "bud.pnl-net": { "Net profit": "Net profit, after tax", "Revenue": "Revenue, before costs" },
  "bud.allocation-value": {
    "Channel A: its CAC is lower": "Channel A: its CAC is lower, so the same budget brings more customers",
    "Split evenly": "Both, in equal shares: this always limits the risk",
  },
  "bud.sensitivity": { "Advertising": "Advertising (it is the cost that can be changed most quickly)" },
  "bud.cash-profit": {
    "Always: the customers are profitable": "Always: profitable customers never drain the cash of a business",
    "Never: growth always burns cash": "Never: growth burns cash that does not come back",
  },
  "stat.centre": {
    "The mean: it uses every value": "The mean: it uses every value, viral day included",
    "Neither": "Neither: a typical day cannot be described",
  },
  "stat.percentile": {
    "The average parcel takes this time": "The average parcel takes this time; half of them take longer",
    "90% of parcels take exactly this time": "90% of parcels take exactly this time; the others are late or lost",
  },
  "stat.spread": {
    "The same: same mean": "Both the same: only the mean matters for stock",
    "B: its sales vary more": "B: its sales vary more, so it sells more on good days",
  },
  "stat.independence": { "No: buyers are more common among openers": "No: buyers are clearly more common among openers" },
  "stat.bias": {
    "The sample was too small": "The sample was too small to compute a reliable average satisfaction",
    "Satisfaction cannot be measured": "Satisfaction is an opinion, so it cannot be measured",
  },
  "stat.lln": {
    "The true rate changes over time": "The page gets better with time: its true rate moves towards the last value on the chart",
    "Early visitors convert better": "Early visitors are more motivated than the ones who come later",
  },
  "stat.se-mean": { "The standard error": "The standard error of the mean", "Both equally": "Both, equally well" },
  "stat.ci": {
    "The method gives intervals that contain the true rate in about 95% of samples; this one is our estimate of where it lies": "In about 95% of samples, an interval built this way contains the true rate",
    "95% of visitors convert within this range": "95% of the visitors convert at a rate that lies within this range",
  },
  "stat.correlation": {
    "That spend and sales move together — possibly both driven by the season, so not the effect of ads": "That spend and sales move together, possibly both driven by the season",
    "Nothing: correlation is meaningless": "Nothing: a correlation between two series over time is always meaningless",
    "That each euro of ads causes sales": "That each euro of ads causes sales, in the proportion given by r",
  },
  "stat.selection": {
    "Yes: the difference is large": "Yes: such a large difference between two groups must come from the app",
    "Yes, if the groups are large": "Yes, as long as there are many customers in both groups",
  },
  "exp.allocation": {
    "So that the groups differ only by chance and by the treatment, not by who chose them": "So that the groups differ only by chance and by the treatment",
    "Because it is faster": "So that the test ends sooner, with fewer users needed in each group",
    "To make the groups the same size": "So that both groups have exactly the same size",
  },
  "exp.guardrail": { "Yes: the guardrail holds": "Yes: the guardrail holds; the primary metric decides" },
  "exp.mde": { "Yes": "Yes: any true effect is detected with enough days" },
  "exp.duration": {
    "Stop as soon as the result is significant": "Analyse every day and stop as soon as the result is significant",
    "Stop when the manager is convinced": "Stop when the trend looks stable to the team",
  },
  "exp.pvalues": {
    "If there were no true difference, data at least this extreme would occur about 3% of the time": "With no true difference, data this extreme would occur about 3% of the time",
    "The effect is 3%": "The treatment improves the conversion rate by about 3% on average",
    "There is a 97% probability that the treatment works": "There is a 97% probability that the treatment works better than the control",
  },
  "exp.newcombe": { "No: all plausible differences are on one side of 0": "No: all the plausible differences are on one side of 0" },
  "exp.power-read": {
    "It proves there was no effect": "It proves that there was no effect to detect in this test",
    "It shows the test was well designed": "It shows that the test was well designed, whatever its result",
  },
  "exp.peek": {
    "Fix the sample size in advance, or use a sequential method designed for repeated looks": "Fix the sample size in advance, or use a sequential method",
    "Lower the sample size": "Use a smaller sample, so that there are fewer daily looks",
    "Look more often": "Look more often, and keep the result that appears most",
  },
  "exp.srm": { "No: the split is compatible with chance": "No: a split like this one is compatible with chance under a working 50/50 assignment, so results can be read" },
  "exp.novelty": {
    "The test is broken": "A broken test: the effect of a design cannot change from one week to the next",
    "Seasonality in week 1 only": "Seasonality: week 1 was a better week for both groups",
  },
  "ana.attribution": {
    "No: both share out credit by a rule; only an experiment (holdout, geo test) measures what the channel caused": "No: both share out credit by a rule; only an experiment measures impact",
    "Yes, linear attribution does": "Yes: linear attribution does, since it counts every touchpoint of the journey",
    "Yes, last-click does": "Yes: last-click does, since the last ad is what triggers the purchase",
  },
  "ana.regression": {
    "No: far outside the spend observed (extrapolation); saturation and other factors may change the relation": "No: this is far outside the spend observed so far",
    "Yes, if R² is high": "Yes, as long as R² is high on the weeks observed so far",
    "Yes: the line continues": "Yes: the line continues with the same slope",
  },
  "ana.r2": {
    "It makes the slope causal": "It makes the slope causal, because the sale was decided before the spend",
    "None: R² is high": "None: with a high R², the slope measures the effect of spend alone, whatever else changes",
  },
  "ana.geo-design": {
    "Choose regions far apart, with little commuting or shared media between test and control": "Choose regions far apart, with little commuting or shared media",
    "Use national TV in the test regions": "Use national TV, so that the test regions are fully covered",
    "Choose neighbouring cities for test and control": "Choose neighbouring cities, so that their customers are as alike as possible",
  },
  "ana.leakage": {
    "Leakage: the model learns from weeks after the ones it predicts; test periods must come after training": "Leakage: the model learns from weeks after the ones it predicts",
    "None": "None: random weeks make the test set more representative of the year",
    "It makes the test set too small": "The test set becomes too small to compute an error",
  },
  "exec.kpi": {
    "Website sessions": "Website sessions and page views, together",
    "Social media followers": "Social media followers and reach, together",
    "Total revenue alone": "Total revenue, compared with last month",
    "Average order value alone": "Average order value, compared with last month",
    "Brand awareness": "Brand awareness, measured by a yearly survey",
    "Number of new products": "Number of new products launched this quarter",
    "Cost per click": "Cost per click, by campaign and by week",
    "Impressions": "Impressions and share of voice, by channel and by week",
    "New customer count": "New customer count, compared with the same month last year",
  },
  "exec.missing": {
    "Contribution margin and what revenue would have been without the extra spend (seasonality, incrementality)": "Contribution margin, and what revenue would have been without the extra spend",
    "The colour scheme of the dashboard": "Website sessions and page views for each day of the period, by type of device",
    "The number of slides in the deck": "The number of campaigns, ads and audiences behind the extra spend",
    "Last year's office costs": "The office costs of the last two years, by month and by site",
  },
  "exec.tree": {
    "As the team's judgement, with the reasoning behind them and what would change them": "As the team's judgement, with the reasoning behind them",
    "Leave them out: boards dislike uncertainty": "Leave them out, since a board needs one single figure",
    "As measured facts": "As measured facts, since they were used in a calculation",
  },
  "exec.headline": (options, expected) => options.map((o, i) => (i === expected ? o.replace("; we propose one action and a decision by Friday", ": one action to decide") : {
    "Many metrics moved this quarter; see the 24 charts below": "Many metrics moved this quarter, up or down: see the 24 charts below for the details",
    "Q3 marketing performance overview": "Q3 marketing performance overview: spend, traffic, conversion and contribution",
    "Everything is on track": "Everything is on track overall, although some of the figures moved",
  }[o] ?? o)),
  "exec.chart": {
    "Remove the axis labels": "Remove the axis labels, so that readers look only at the bars themselves",
    "Use 3D bars": "Use 3D bars, so that the difference is easier to see",
  },
  "exec.quality": {
    "A good decision with a bad outcome: judge the process and the information, not only the result": "A good decision with a bad outcome: judge the process, not only the result",
    "A great decision, because it made money": "A great decision, because it made more money than was expected",
    "A bad decision, because it lost money": "A bad decision, because it lost money that another choice would have saved",
    "Impossible to judge": "Impossible to judge: only the next results will tell us if it was right",
  },
  "exec.voi": { "No: it costs more than it is worth": "No: the information costs more than it is worth" },
};

// Version 2 of a generator: the same case, with the texts above.
export const withOptionsV2 = (id, make) => (seed) => {
  const ex = make(seed);
  const change = OPTIONS_V2[id];
  const fields = ex.fields.map((f) => {
    if (!f.options) return f;
    const options = typeof change === "function" ? change(f.options, f.expected) : f.options.map((o) => change[o] ?? o);
    return { ...f, options };
  });
  return { ...ex, id: ex.id.replace("@1-", "@2-"), fields };
};
