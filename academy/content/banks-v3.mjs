// Quick checks, version 3: same questions and same right answers, with wrong
// answers as developed as the right one. In version 2 the right answer was the
// longest in 78% of the questions, so it could be picked without knowing it.
//
// lesson id -> question id -> the two wrong answers of version 3. A question
// that is not here keeps its wrong answers. Lessons without an entry stay at 2.
export const WRONG_V3 = {
  "math.percentages": {
    base: ["The amount left after the fee", "€100, as for any percentage"],
  },
  "math.change": {
    base: ["€250, the most recent value", "€225, halfway between the two"],
  },
  "math.points": {
    pp: ["Up 25 percentage points, from 4% to 5%", "Up 1%, because 5 − 4 = 1"],
    "margin-move": ["Down 5%, because 50 − 45 = 5", "Down 10 points, a 5% relative fall"],
    which: ["The change in percent, written “up x%”", "The new rate, since the old one is past"],
  },
  "math.averages": {
    weighted: ["Exactly 45%, halfway between the two margins", "60%, because the higher margin always wins"],
    mix: ["It is impossible: the overall average must stay equal too", "Every group must have lost some of its customers"],
    when: ["When some of the values are higher than the others", "Only when the values are amounts of money"],
  },
  "math.data": {
    axis: ["The values written on the bars are €40,000 too low", "Nothing: where an axis starts never changes the reading"],
    credited: ["That email caused €30,000 of sales that would not exist without it", "That email is the channel with the best return on its cost"],
    first: ["The tallest bar and its value", "The colours and the legend"],
  },
  "fin.revenue": {
    vat: ["It is a cost, so it is already counted in COGS", "It is too small to change a decision"],
    returns: ["Stays the same: the sale was already made", "Goes down only if the product cannot be resold"],
  },
  "fin.cogs": {
    rent: ["Rent of the warehouse that stores them", "Salary of the manager who advertises them"],
    reseller: ["Warehouse rent, office rent and the salaries of the team", "Advertising, discounts and payment fees on each order"],
  },
  "fin.gross-profit": {
    negative: ["Advertising costs more than it brings back", "Revenue is lower than last month"],
    "not-net": ["No: a large gross profit is money already earned", "Only if it sells its products below their cost"],
  },
  "fin.gross-margin": {
    meaning: ["Products are sold for 45% more than what they cost to buy", "45 cents of each euro of sales are left once every cost is paid"],
  },
  "fin.markup": {
    compare: ["Exactly 40%, the same thing", "Lower than 40%"],
    base: ["The period: a month for markup, a year for margin", "Markup includes advertising, margin does not"],
  },
  "fin.cost-behaviour": {
    "volume-cut": ["It halves, because there are half as many orders to pay for", "It stays the same, because each order costs what it costs"],
    shipping: ["A fixed cost", "Part of revenue"],
    "unit-cost": ["Doubles, because total costs double as well", "Stays the same, because prices do not change"],
  },
  "fin.contribution": {
    variable: ["The monthly subscription of the online shop software", "The rent of the office, divided by the number of orders"],
    fee: ["A fixed cost, because the rate never changes", "Part of COGS, because it is paid on each sale"],
  },
  "fin.break-even": {
    negative: ["Fixed costs ÷ €2, rounded up to the next order", "A very large number, but it exists"],
  },
  "fin.month": {
    order: ["Contribution → gross profit → revenue → result after fixed costs", "Revenue → contribution → gross profit → result after fixed costs"],
  },
  "fin.sheet": {
    why: ["It rounds the result more precisely", "A typed number cannot be formatted"],
    "typed-total": ["The sheet notices the change and updates the total by itself", "The cell shows an error because the formula is missing"],
  },
  "acq.funnel": {
    ctr: ["Conversions", "The amount spent"],
    where: ["The ad's image, since it does not attract enough people", "The number of impressions, which must be too low"],
  },
  "acq.costs": {
    cpm: ["1,000 clicks", "One million impressions"],
    zero: ["€0, since nothing was bought", "€800, the amount spent"],
  },
  "acq.blended": {
    once: ["Returning customers never see any advertising, so they cost nothing", "Counting them would make the figure change from month to month"],
  },
  "acq.roas-mer": {
    profit: ["€3 of profit left for each €1 of ads", "Sales are three times higher than without ads"],
    mer: ["Attributed revenue with the spend of one campaign", "Total profit with total advertising spend"],
    falling: ["The shop's own revenue figures must be wrong, since the platforms agree", "The platforms charge more per click, which lowers MER but never ROAS"],
  },
  "acq.first-order": {
    loss: ["Whenever its revenue grows from one month to the next, whatever the cost", "Never: a loss on the first order cannot be recovered later on"],
    "max-cac": ["The full price paid for that first order", "The gross profit of the whole month"],
  },
  "acq.incrementality": {
    holdout: ["The people who saw the ads but did not click on any of them", "The best customers, set aside because they buy without any ads"],
    budget: ["Attributed ROAS, as shown by the platform", "CTR, because clicks come before sales"],
    brand: ["Brand searches bring people who never buy", "ROAS cannot be computed on brand searches"],
    random: ["So that it contains only people who are likely to buy", "Because platforms do not accept any other method"],
  },
  "cust.basics": {
    freq: ["Days in the stated period", "Revenue over the same period"],
    lever: ["Nothing: revenue cannot grow then", "The shop attracted new visitors"],
    loyal: ["The same revenue, as AOV is equal", "Less, as each order is smaller"],
  },
  "cust.retention": {
    repeat: ["Orders placed after each customer's first one", "Orders divided by the number of customers"],
    new: ["They usually pay a lower price during their first few months", "They are already counted as lost customers in the churn rate"],
    growth: ["No: a rising count proves that few customers cancel", "Only if the average price falls in the same month"],
  },
  "cust.cohorts": {
    what: ["All the customers who bought during a month, new or not", "Customers who came from the same channel, whatever the date"],
    per: ["The customers who ordered that month, since the others bring no revenue", "The orders of that month, whoever placed them"],
    discount: ["Month 1: the customers who return first are always the best", "Neither: only the size of the cohort matters for profit"],
    noise: ["Fully: a percentage does not depend on the number of customers behind it", "More than a big cohort, since each customer is easier to follow"],
  },
  "cust.ltv": {
    horizon: ["At least 1,000 customers in the base", "A subscription, never one-off orders"],
    which: ["Revenue LTV, before any cost", "Either one: the ratio is the same"],
    forecast: ["Measured, since the first six months are real", "Certain, if the cohort is large enough"],
  },
  "cust.ltv-cac": {
    rule: ["The business is profitable, because each customer brings back three times what was spent to win them", "Customers stay at least three years before they leave"],
    cash: ["A: a higher ratio always means more cash", "Neither: the payback month has no effect on cash"],
    payback: ["Revenue per customer first exceeds the CAC", "The average customer places a second order"],
    below1: ["Acquisition is cheap enough to spend more on it without any risk", "The LTV has been computed wrongly, as it can never be below the CAC"],
  },
  "cust.subscription": {
    assume: ["No customer ever cancels their plan", "The price rises a little every month"],
    ecom: ["Its customers buy cheap products, so the result is always too small", "Its customers all leave in the first month, so churn is 100%"],
  },
  "bud.pnl": {
    which: ["Net profit, after tax and interest are paid", "Gross profit, before advertising is counted"],
    cash: ["No: one of the two figures must be an error", "Only if revenue fell during the same month"],
  },
  "bud.operating": {
    down: ["Falls by exactly 10%, like revenue", "Falls by less than 10%"],
  },
  "bud.marketing-budget": {
    td: ["The number of customers the plan needs", "The CAC measured last month"],
    bu: ["A fixed share of the revenue that is forecast", "What the main competitors spend in the same period"],
    gap: ["Spend €90k and keep the target unchanged, hoping that CAC falls on its own", "Spend €120k without saying so, since the plan needs these customers"],
    pct: ["Yes: the same share of revenue buys the same result", "Only if the two companies also have equal revenues"],
  },
  "bud.revenue-forecast": {
    compound: ["6.00%", "3.00%"],
    cut: ["Lower during that month only, then back to its usual level", "Unchanged, because returning customers do not need any ads"],
  },
  "bud.cost-forecast": {
    step: ["Grows a little with every order that is placed", "Never changes, whatever the volume"],
    first: ["Net profit, then work backwards", "Tax and interest"],
    jump: ["It grows by 5%, exactly like orders", "It stays the same: staff is a fixed cost"],
    margin: ["No: profit can grow only as fast as revenue", "Only if prices are raised as well"],
  },
  "bud.variance": {
    fav: ["Favourable: €2k more activity", "Zero, as both are close to €20k"],
    good: ["Yes: spending less than the budget is always a favourable result", "Yes, and the budget of every other channel should be cut as well"],
    split: ["Nothing: revenue is on budget, so the plan is being followed", "Only the AOV, since it is the larger of the two variances"],
  },
  "bud.allocation": {
    even: ["The largest audience, up to its limit", "The highest last-click ROAS"],
    value: ["CAC, the lowest first", "Clicks per euro of spend"],
    cheap: ["Yes: the cheapest customers are always the best ones", "Yes, as long as its audience is large enough"],
    cash: ["Put the whole budget there: it is the best channel in the end", "Ignore cash: a profitable channel always finances itself in time"],
  },
  "bud.marginal": {
    stop: ["Yes: the average CAC of €30 is still below €45", "Yes, as long as the campaign's ROAS stays above 1"],
    model: ["The attribution report of each platform", "The average CAC of last year, by channel"],
  },
  "bud.scenarios": {
    def: ["The outcome that the team commits to deliver, whatever happens", "A separate model, rebuilt from scratch for each possible case"],
    shared: ["Copied by hand into each scenario, then adjusted", "Left out, since they do not change"],
    low: ["Delete the low case, since it would worry the board for nothing", "Ignore it, because the base case is more likely to happen"],
    prob: ["Yes: by definition, base means the outcome with the highest probability", "No: it is always the least likely of the three"],
  },
  "bud.sensitivity": {
    be: ["Which value of an assumption is the most likely to be observed", "How much profit the plan makes when nothing changes"],
    rank: ["On the advertising budget", "On both, for the same time"],
    vs: ["Scenarios need probabilities for each case; sensitivity needs none of them", "They are two names for changing one assumption at a time"],
  },
  "bud.cash": {
    formula: ["Opening cash + revenue − costs", "Operating profit − payments"],
    growth: ["Rises at once with the new sales", "Stays level, as CAC is paid back"],
    stock: ["Yes: when a month is profitable, cash must rise", "Yes: the stock should have been counted as a loss"],
  },
  "stat.centre": {
    "median-def": ["The value that appears most often in the data", "The total divided by the number of values"],
  },
  "stat.quantiles": {
    p90: ["About 90% of parcels take exactly 6 days", "The average parcel arrives after 6 days"],
    iqr: ["All the data except outliers", "The top quarter of the data"],
    sla: ["The mode, the most frequent load time", "The mean again, over a longer period"],
    robust: ["It jumps, as €5,000 is far away", "It becomes zero"],
  },
  "stat.spread": {
    zero: ["The mean of the values is 0", "The values cancel each other"],
    plan: ["The one with an SD of 0.5 days", "Neither: their average delay is the same"],
    same: ["No: the same average means the same risk", "Only if their daily budgets are different"],
  },
  "stat.sample": {
    param: ["The sample variance s²", "The population SD σ"],
    large: ["Yes: the result is about 10% lower with n − 1", "Yes: only n − 1 can be used above 1,000 values"],
    all: ["Sample: twelve values are too few to be a population", "Sample: last year is only one year among many"],
  },
  "stat.outliers": {
    skew: ["Left-skewed", "Roughly symmetric"],
    remove: ["Delete it: a flagged value is an error by definition", "Replace it by the mean, so that the total changes less"],
    bot: ["Very fast readers, who should be kept in the data", "A tracking delay that will be corrected later on"],
  },
  "stat.probability": {
    given: ["All conversions", "All visitors, mobile or not"],
    swap: ["Yes: the two statements describe the same share", "Yes, provided that new cards are common"],
    cause: ["Opening the email makes people buy three times more, so more emails should be sent", "Nothing at all: openers and non-openers can never be compared"],
  },
  "stat.binomial": {
    assume: ["A probability that rises after each failure", "At least one success among the tries"],
    zero: ["Very: with a 10% rate, ten calls give exactly one sale", "It is almost impossible, below 1% of the time"],
    judge: ["Which of the two sold more, since both made 20 calls", "Their average order value, which matters more than counts"],
  },
  "stat.normal": {
    fit: ["Yes: any quantity measured in euros is normal", "Yes, once a few more orders are added"],
    clt: ["Because each visitor's decision follows a normal curve", "Because a rate between 0 and 1 is always normally distributed"],
  },
  "stat.sampling": {
    bias: ["The random variation that comes from a sample being small", "A mistake made while computing the average"],
    lln: ["A run of bad luck is soon compensated by a run of good luck", "Any sample is accurate once it has more than 1,000 values"],
    big: ["Yes: 50,000 answers are enough for any question", "Yes, as long as answers are anonymous"],
    early: ["Roll it out now: 12% is four times the usual rate", "Stop it: such a high rate can only mean that the page is broken"],
  },
  "stat.standard-error": {
    what: ["How different one individual is from another in the sample", "How far the sample is from being representative"],
    sqrt: ["Twice as much data", "Half as much data, better chosen"],
    sd: ["It halves, like a standard error", "It doubles with the sample"],
    bias: ["No: a small standard error means the result is right", "Only when the sample has fewer than 30 values"],
  },
  "stat.confidence": {
    meaning: ["Produces an interval that contains 95% of the individual values in the data", "Guarantees that the true value never leaves this interval in later samples"],
    width: ["Twice as many observations", "The same number, at a 99% level"],
    wald: ["Yes: with 40 visitors, the sample is above the usual 30", "Yes, provided that the level is raised to 99%"],
    overlap: ["The rate is 4.2%, the middle of the interval, and can be used as such", "The test failed, since the interval should be a single value"],
  },
  "stat.correlation": {
    linear: ["Any relation, even curved", "How much x causes y"],
    third: ["Nothing: a correlation proves the effect", "Rounding in the monthly figures"],
    prove: ["A strong correlation between using the feature and spending, over a long period", "A survey in which most users of the feature say that they spend more"],
  },
  "exp.design": {
    why: ["So that both groups have exactly the same number of users", "So that the most active users receive the treatment first"],
    unit: ["The metric used to decide the test", "The time each user spends in the test"],
    contam: ["Higher power: more users will see the treatment", "None: sharing a code does not change the groups"],
    sessions: ["The test becomes too cautious: a real effect is harder to detect", "Nothing: more sessions simply give more data to the same test"],
  },
  "exp.metrics": {
    primary: ["Whichever turns out to be significant", "All those that the tool can report"],
    guard: ["Yes: the primary metric won, so the test is a success", "Yes, and remove the guardrail from the next test"],
    base: ["+50 points, so a very large effect", "+0.5 points on every visitor"],
  },
  "exp.hypotheses": {
    h0: ["The treatment improves the metric", "The two groups have the same size"],
    mde: ["The effect that was observed at the end of the test", "The smallest effect that would make the change profitable"],
    small: ["Run it anyway: a longer analysis will show the smaller effect once the data are collected", "Lower α to 1%, so that smaller effects become visible"],
    stop: ["A test costs money for each day that it is running", "Results after the planned date are no longer valid data"],
  },
  "exp.significance": {
    def: ["The probability that H0 is true, given the data collected", "The probability that the treatment works, given the data"],
    t1: ["Missing an effect that really exists", "Measuring the wrong metric"],
    ns: ["The treatment has no effect: this is what a p-value above 0.05 proves", "There is a 30% probability that the treatment works"],
    border: ["Very: A is proven, while B shows that there is no effect", "Very: B points to a negative effect"],
  },
  "exp.ztest": {
    pool: ["Because a larger group always gives a smaller p-value", "Because both groups have the same size"],
    cond: ["At least 30 users, whatever their conversion rate", "Exactly the same number of users in both groups"],
    zero: ["The treatment has no effect, because zero lies inside the interval that was computed", "The lift is 0.6 points, the middle of the interval"],
    bounds: ["Ship it: the whole interval is above zero, so the cost does not matter", "Reject it: an effect below one point can never be worth deploying"],
  },
  "exp.power": {
    def: ["The probability that a significant result is true", "The probability of a false positive when H0 is true"],
    half: ["Twice the sample", "The same sample, for twice as long"],
    post: ["Yes: a low value proves that there is no effect to find", "Yes: a high value shows that the test was well designed"],
    winner: ["The effect is at least 30%, since a small test found it anyway", "Nothing: significance does not depend on the sample size"],
  },
  "exp.fisher": {
    when: ["When both groups have more than a million users", "When the metric is an average, not a rate"],
    dist: ["The normal distribution, with a pooled standard error", "Two binomial distributions, with no fixed total"],
    power: ["The treatment has no effect: an exact test is never wrong", "The treatment is slightly worse than the control"],
    conv: ["One of the two tools has a bug", "The counts were rounded"],
  },
  "exp.business": {
    diff: ["Whether the effect is worth what it costs", "How large the effect is in euros"],
    big: ["The lift is large, since so many users confirm it", "The test is wrong: such a small lift cannot be significant"],
    range: ["Test again until the interval is narrow enough to give a single value", "Abandon: a range of values is not a result that one can act on"],
    mixed: ["Deploy it: the estimate is what will happen, so the low end does not need to be mentioned", "Abandon it, because one of the possible values is negative"],
  },
  "exp.peeking": {
    peek: ["Saves time without changing the error rate", "Lowers the false-positive rate"],
    segment: ["Ship it to that segment, where the effect is proven", "Report the whole test as a success, thanks to this segment"],
    dash: ["Yes, and stop as soon as the result becomes significant", "No: looking at the data makes the whole test invalid"],
  },
  "exp.srm": {
    srm: ["The two groups end the test with different conversion rates", "The sample is smaller than the one computed before the test started"],
    novel: ["A lasting improvement brought by a new design", "A pattern that comes back every year"],
    action: ["Ship it: an 8% gain is larger than any effect of the mismatch", "Reweight the groups to the planned split, then ship"],
    funnel: ["None: step 3 is the same page for both groups", "Lower power only: fewer users are counted at step 3"],
  },
  "exp.holdout": {
    what: ["Receives the campaign twice, to measure the effect of repetition", "Gathers the customers who never open the campaign's messages"],
    iroas: ["Attributed revenue by spend", "Incremental orders by revenue"],
    retarget: ["8: what the platform reports", "4.6: the average of the two"],
    corr: ["Yes: they received it first and spent more afterwards", "Yes, if the difference is large and seen on many customers"],
  },
  "ana.attribution": {
    last: ["The first touchpoint of the journey", "All touchpoints, in equal shares"],
    causal: ["Linear attribution over 30 days", "Last-click attribution"],
    brand: ["Yes: the channel that closes the most sales is the one that creates the most of them", "No: a channel with many last clicks should be cut entirely"],
    models: ["That one of the two models is broken and has to be replaced", "That the tracking data are wrong for at least one of the channels"],
  },
  "ana.regression": {
    slope: ["The value of y in the data when x is equal to 0", "The share of the variation in y that x explains"],
    r2: ["x causes 90% of the changes in y", "Each prediction is right 90% of the time"],
    extrap: ["Yes, provided that R² is high", "Yes: the line continues in the same direction"],
    confound: ["Nothing: a slope isolates the effect of spend", "The effect of spend and random noise only"],
  },
  "ana.mmm": {
    adstock: ["The point after which more spend brings nothing", "The peaks in sales that come back each year"],
    sat: ["Spend no longer has any effect", "Each extra euro brings more response"],
    collin: ["Exactly how much each one brings, since both are in the model", "That TV caused all of it, because its budget is larger"],
    calib: ["As exact ROIs, to the nearest percent", "Only for the channels without clicks"],
  },
  "ana.geo": {
    when: ["Attribution already gives a clear answer for each user", "There are too many users for a normal A/B test"],
    ref: ["To let people get used to seeing the campaign", "To compute the ROAS of the campaign in advance"],
    contam: ["None: a region is defined by where people live", "Higher power, because the two regions are similar"],
    prepost: ["The campaign worked: it brought 15% more sales in these regions", "The campaign had no effect, since sales always rise in December"],
  },
  "ana.rfm": {
    r: ["How much revenue the customer brought", "The retention rate of the segment"],
    desc: ["A causal model of what makes customers buy", "A forecast of what each customer will spend"],
    risk: ["Nothing: frequent buyers always come back", "A price rise, since they are loyal customers"],
    loyal: ["They never respond to discounts, so the test would be the only cost", "A discount can only be given to customers who have stopped buying"],
  },
  "ana.forecast": {
    seasonal: ["November's value, the most recent", "The average of the year"],
    split: ["Train and test on days picked at random", "Test on the same data used for training"],
    leak: ["None: a promotion calendar is reliable information", "None, as long as accuracy improves"],
    mape: ["It ignores the days on which the forecast was wrong", "It gives the errors in units, not in percent"],
  },
  "exec.dashboard": {
    start: ["All the data available, so that nothing is missed", "The default reports of the tools in use"],
    lead: ["Confirms a result once it is known", "Is always expressed in euros"],
    vanity: ["Website sessions and page views", "Social media followers by month"],
    missing: ["Who made the chart, and whether its colours match the other dashboards of the company", "Nothing: revenue is growing, so the plan is working"],
  },
  "exec.allocation": {
    tradeoff: ["Higher profit now, since there are more orders", "No change in profit, as spend and revenue rise together"],
    constraint: ["Rank the plans from the safest to the riskiest one", "Replace the objective when cash becomes low"],
    horizon: ["Only this quarter: later results are not certain", "Only the lifetime value of the customers it brings"],
    none: ["Pick the plan that brings the most customers and leave the floor out of the report", "Choose the plan closest to the floor without saying so"],
  },
  "exec.risk": {
    ev: ["The outcome with the highest probability", "The middle point between the best and the worst case"],
    voi: ["It is cheap enough to fit in the budget of the project", "The decision is already made and has to be justified to the board"],
    downside: ["Take A: a higher EV is always the better choice", "Take A: 10% is too unlikely to be considered"],
    probs: ["As measured facts, with two decimals to show they were computed", "Not at all: a probability without data should never be written"],
  },
  "exec.reporting": {
    first: ["The method and the data sources used", "The history of the project so far"],
    bad: ["Put them on the last page, after everything that went well", "Wait for the next quarter, since the results may improve"],
    uncert: ["A single precise number, so that the reader is not confused", "No forecast at all until the uncertainty is gone"],
  },
  "exec.decision": {
    quality: ["The outcome only: a good decision is one that worked", "The experience of the person who takes it"],
    record: ["To show who was responsible if it goes wrong", "To make sure that nobody changes them later"],
    luck: ["The process was right, since the result was good", "Analysis slows down launches that would work anyway"],
    review: ["The results of marketing and the results of finance", "The people who agreed and the people who did not"],
  },
  // The lessons written in December 2026: their wrong answers were often too short.
  "fin.promotions": {
    "best-week": ["Which channel brought the most orders, and who runs it?", "Can we make the same offer again as early as next week?"],
    basket: ["No: the average basket is still under the limit of €60", "Yes: each customer now spends €7 more than before"],
  },
  "fin.sheet-lookup": {
    silent: ["A cell that shows #N/A in the table", "A cell that shows #REF! after a move"],
  },
  "fin.sheet-check": {
    growing: ["The whole column A, down to the end", "Only the cell A5, on its own line"],
  },
  "fin.sheet-dates": {
    "month-unfinished": ["May is 56% lower than April: find out why", "April was an exception, May is normal again"],
    "which-date": ["Read it as 3 April, as in Europe", "Read it as 4 March, as in the US"],
  },
  "acq.click-value": {
    negative: ["A search that costs less than the others for one click", "A word that unhappy customers write in their reviews"],
    cheap: ["Can we buy twice as many clicks at this price?", "Which setting did we change to get this price?"],
    ideas: ["Raise the bid, to be seen before the other shops", "Lower the price of the lamps for these visitors"],
    few: ["The page is broken: nobody could finish an order", "The search does not work: stop it today"],
  },
  "acq.creators": {
    holiday: ["The video doubled the orders: book the next one", "The video did nothing: it was only Christmas"],
  },
  "acq.leads": {
    quarrel: ["Whether the sales team works enough hours for them", "How to bring twice as many contacts again next month"],
    big: ["The worth only: the chances are already inside the average", "Nothing before this customer has given their answer"],
  },
  "cust.email": {
    silent: ["Everything is fine: the orders are what counts, and they are stable", "The subject lines are too short, and people no longer see them"],
    holdout: ["Count all the orders that come after a click in it", "Ask the customers if they liked it, and how much"],
  },
  "cust.carts": {
    half: ["To send it to them the next day, when it is quiet", "To pay for fewer e-mails and spend less on tools"],
    surprise: ["Send three reminders instead of one, a day apart", "Make the last button larger, and in another colour"],
    code: ["They like the shop less than before: ask them why", "The form has become too long: take two fields away"],
  },
  "cust.referrals": {
    cheat: ["This customer is very popular and knows many people", "The adverts have started to work in this family"],
    when: ["On the first visit, before any order, as this is when most people see the page", "In the e-mail that says sorry for a late parcel, to give them something nice"],
  },
  "bud.stock": {
    point: ["When the last piece has left the shelf", "On the first working day of each month"],
    safety: ["The sales of an average period, until the order arrives", "The products that arrive broken from the supplier"],
  },
  "bud.invest": {
    payback: ["How much money the purchase brings in all its life", "The rate that the bank will ask for the loan"],
    later: ["Because the tax office keeps one half in the meantime", "Because the shop may lose count of it before then"],
  },
  "bud.finance-words": {
    dep: ["The money that is kept each year to repair it", "The price of the machine that will replace it"],
    cash: ["Yes: it is the money that is left at the end of the year", "No: only the net sales can be spent on advertising"],
    growth: ["The prices are too high for the new customers", "The profit was calculated with the VAT inside"],
  },
  "stat.survey": {
    seven: ["They count as a happy customer, a little", "They count as an unhappy customer, a little"],
    more: ["Get twice as many answers in the same way", "Ask the same people twice, a week apart"],
    small: ["The parcel brought 4 points: keep it for all the orders", "The parcel does not work: 4 points are far too few"],
    why: ["Send them the same question again a week later", "Give a voucher to all those who gave a low mark"],
  },
  "exec.question": {
    platform: ["It counts each advert twice, as all platforms do", "It shows the sales with a delay of one month"],
  },
  "exec.market": {
    up: ["The smallest number that is found in a report", "The customers who have the least money to spend"],
  },
  "exec.goals": {
    result: ["Send eight newsletters to all the former customers before June", "Be the shop that people love and talk about with their friends"],
    boss: ["No, the plan is closed until the next quarter", "Yes, we will find the time in the evenings"],
    game: ["A larger prize, so that the contest reaches people who like the shop", "A goal of 2,000, as 1,000 was clearly too easy for this kind of contest"],
    missed: ["Look for the person who is responsible for it", "Write 70% as the next goal, to be sure to reach it"],
  },
};

// A few right answers whose length alone gave them away, said more shortly.
export const RIGHT_V3 = {
  "cust.ltv-cac": { rule: "Nothing by itself: it depends on the horizon, the payback and the fixed costs" },
};
