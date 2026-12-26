// Quick checks, version 4: same questions and answers as version 3, with
// explanations written for the person who was wrong. Many earlier ones were
// a reminder for somebody who already knew (“At risk.”, “SE ∝ 1/√n”). These
// say why the right answer is right, then where the usual trap is.
//
// lesson id -> question id -> explanation. A question that is not here keeps
// its explanation. “math.ratios” stays at version 2, which a published test
// names.
export const WHY_V4 = {
  "math.percentages": {
    decimal: "“Percent” means “out of 100”: 8 ÷ 100 = 0.08. The trap is 0.8, which is 80%.",
    base: "The fee is a part of the order, so you calculate it on the order: 15% of €40 = €6. Always ask “a percentage of what?”",
  },
  "math.change": {
    base: "A change is measured from where you started: (250 − 200) ÷ 200 = +25%. Dividing by 250 would compare with the end.",
    sign: "450 − 500 = −50, and −50 ÷ 500 = −10%. The minus sign tells the reader that the figure fell.",
  },
  "math.points": {
    pp: "Two true ways to say it: the rate gained 1 point (5 − 4), and that point is a quarter of the old rate (1 ÷ 4 = +25%). “Up 1%” would mean from 4% to 4.04%.",
    "margin-move": "45 − 50 = −5 points. Compared with the old rate, −5 ÷ 50 = −10%. “Down 5%” would mean from 50% to 47.5%.",
  },
  "math.averages": {
    mix: "With more small orders in the total, the average moves towards them, even if each group is the same as before. So look at the groups before you look for a cause.",
    when: "A group of 1,000 orders must count more than a group of 10. A simple average gives both the same importance.",
  },
  "math.data": {
    credited: "A tool gives the sale to a channel with a rule, for example “the last click”. The customer may have bought without the email.",
    first: "The same bar can mean €400 or €400,000. The title, the unit and the scale tell you what you are comparing.",
  },
  "fin.revenue": {
    vat: "The customer pays VAT, and the shop sends it to the state. This money only passes through the shop, so it is never revenue.",
    returns: "The shop gave the money back, so this sale brings nothing. It does not matter whether the product can be sold again.",
    "vat-share": "€120 is 120% of the price without VAT, so divide: €120 ÷ 1.2 = €100. Taking away 20% of €120 gives €96, which is too low.",
  },
  "fin.cogs": {
    stock: "COGS is the cost of the products that left with a customer. The rest is still in the warehouse: it becomes COGS when it is sold.",
  },
  "fin.gross-profit": {
    negative: "Gross profit is net revenue minus the cost of the products. Advertising is not in it, so only a price below the product cost makes it negative.",
    "not-net": "Gross profit must still pay the advertising, the salaries and the rent. If they cost more, the shop loses money.",
  },
  "fin.gross-margin": {
    meaning: "The rate is a share of sales: products take 55 cents of each euro and 45 are left. These 45 cents must still pay every other cost.",
    base: "A margin rate is a share of the price, so it divides by revenue. If you divide by COGS, you get the markup.",
    target: "If 60% of the price is margin, the cost is the other 40%. So price = cost ÷ 0.4. The trap is ÷ 0.6, which gives a 40% margin.",
  },
  "fin.markup": {
    hundred: "You add 100% of the cost, so the price is twice the cost: cost €10, price €20. The €10 of margin is half of the price.",
    base: "The euros are the same, but markup divides them by the cost and margin by the price. The cost is smaller, so the markup is the higher figure.",
  },
  "fin.cost-behaviour": {
    rent: "The rent is the same with 10 orders or 1,000 in the month. A cost is variable only if one more order increases it.",
    shipping: "No order, no shipping; one more order, one more parcel to pay. That is what makes a cost variable.",
    "unit-cost": "The variable cost of one unit does not change. But the same rent is now shared by twice as many units, so each one carries half as much.",
  },
  "fin.contribution": {
    fee: "The fee is paid only when there is an order, so it is a variable cost. A fixed rate (2%) does not make a fixed cost: the euros grow with sales.",
    "vs-gross": "Both start from the price and remove the product cost. Contribution also removes shipping, fees and other variable costs, so it cannot be higher.",
  },
  "fin.break-even": {
    negative: "Break-even works when each order pays a small part of the fixed costs. Here each order adds €2 to the loss, so selling more makes it worse.",
    "price-cut": "Costs stay the same, so the whole price cut is taken from the contribution of each order. More orders are then needed to pay the same fixed costs.",
  },
  "fin.month": {
    order: "Start with sales, then remove the products (gross profit), the other variable costs (contribution) and the fixed costs (result).",
    lever: "Revenue and product costs do not change, so gross profit does not change either. The shop now pays shipping, which comes after gross profit.",
  },
  "fin.sheet": {
    start: "The = sign tells the sheet to calculate. Without it, B2/C2 is only text.",
    order: "× and ÷ come before + and −: 4 ÷ 2 = 2, then 10 − 2 = 8. To subtract first, write =(10-4)/2, which gives 3.",
    why: "The formula reads the cells again each time they change. A typed number stays as it was, and can become wrong without a warning.",
    "typed-total": "The cell holds a number, not a calculation, so nothing links it to the figures above. The sheet shows no error: you must notice it yourself.",
  },
  "acq.funnel": {
    ctr: "CTR answers “how many of the people who saw the ad clicked?”. So the people who saw it, the impressions, go below the line.",
    double: "Orders = impressions × CTR × conversion rate. Twice as many clicks that buy at the same rate give twice as many orders.",
    "cvr-base": "The conversion rate answers “how many of the clicks became orders?”. Impressions belong to CTR, one step before.",
  },
  "acq.costs": {
    cpm: "The M is the Roman numeral for 1,000 (“mille”), not “million”. A CPM of €5 means €5 for 1,000 times the ad is shown.",
    zero: "€800 ÷ 0 has no answer. Writing €0 would make the worst campaign look like the cheapest, so report “€800 spent, no conversion”.",
    lever: "CPA = CPC ÷ conversion rate. If twice as many clicks become orders, you need half as many clicks for one order.",
    "cpm-up": "The same number of impressions brings the same number of orders, and only their price has changed: +20%. So each order costs 20% more.",
  },
  "acq.blended": {
    once: "CAC is the price paid to win a new customer, and a person is new only once. Later orders count in the value of the customer (chapter 4).",
    organic: "These customers add to the number below the line, but no ad spend goes above it. The same cost shared by more customers is lower.",
    attribution: "Blended CAC divides all acquisition costs by all new customers, so nobody has to decide which ad brought whom. Paid-media CAC needs that decision.",
    returning: "80 people became customers. The other 120 purchases came from people who were customers already, so nobody was acquired.",
  },
  "acq.roas-mer": {
    profit: "ROAS is revenue credited to ads ÷ ad spend. Products, shipping and fees must still be paid with these €3, so it is not profit.",
    mer: "MER takes the whole business: all the revenue, all the marketing spend. ROAS looks only at what one platform credits to itself.",
    falling: "The platforms still claim the same sales, but the shop gets less for each euro of marketing. They may be claiming customers who would have bought without the ads.",
    "roas-def": "ROAS means “return on ad spend”: what each euro of ads brings back. So the ad spend goes below the line.",
  },
  "acq.first-order": {
    be: "Each euro of revenue leaves €0.50 after variable costs. To pay back €1 of ads, you need €2 of revenue: 1 ÷ 0.5 = 2.",
    loss: "The first order can cost more than it brings if the customer orders again. This must be checked with real customers: it is the LTV question of chapter 4.",
    margin: "Break-even ROAS is 1 ÷ contribution rate: 2.5× for A and 4× for B. A ROAS of 3 is above the first and below the second.",
  },
  "acq.incrementality": {
    holdout: "These people show what happens without the ads. Chance must choose them: people who did not click, or the best customers, are different from the start.",
    budget: "New budget is worth it only if it brings sales that would not exist without it. Attributed ROAS also counts people who would have bought anyway.",
  },
  "cust.basics": {
    aov: "“Order value” is for one order, so divide by the orders. Dividing by customers gives the revenue per customer.",
    freq: "It answers “how many orders does one customer place?”. Always say the period: 2 orders a year and 2 orders a month are very different.",
    lever: "Revenue = customers × frequency × AOV. If the first and the last do not change, only the frequency can explain the growth.",
    loyal: "Revenue per customer = AOV × frequency. With the same AOV, three times the orders is three times the revenue.",
  },
  "cust.retention": {
    repeat: "It is a share of people: how many customers came back at least once. Orders ÷ customers is another figure, the purchase frequency.",
    new: "Retention asks: of the people here at the start, how many are still here? A person who arrived later would make the result look better than it is.",
    growth: "50 people can leave while 80 arrive: the count rises by 30 and hides the 50. Measure churn on its own.",
    compound: "Each month keeps 95% of those who are left: 0.95 multiplied 12 times ≈ 0.54. The trap is 12 × 5% = 60% lost, as if the group never got smaller.",
  },
  "cust.cohorts": {
    what: "A cohort is a group with the same start, for example the first order in March. Then you can compare month 2 of one group with month 2 of another.",
    per: "Each row then uses the same number of customers, so you can add the months together. With only those who ordered, the total would be too high.",
    discount: "Month 1 happens once, but better returns from month 3 on repeat month after month. Add all the months before you compare.",
    noise: "25% of 40 is 10 people. Two more or two fewer give 30% or 20%, without any real change.",
  },
  "cust.ltv": {
    horizon: "€60 over one year and €60 over five years are not the same customer. Say the period, and what you supposed for it.",
    which: "CAC is money spent, so compare it with money that is really left: the contribution. Most of the revenue is used to pay products and shipping.",
    forecast: "You saw 6 months. For the next 18, you suppose that customers will behave in a certain way, so say it when you give the figure.",
    optimistic: "The result changed because you changed a supposition, not because of the shop. See what earlier customers really did.",
  },
  "cust.ltv-cac": {
    rule: "3 is a habit, not a law. The LTV may be too optimistic, the money may come back too late, and the fixed costs are not in the ratio.",
    cash: "With A, the shop waits 18 months to get its money back; with B, 2 months. The better ratio is no help if the shop cannot pay its bills before then.",
    payback: "Add the contribution of each month until it covers the CAC. Revenue would reach it too early, because products and shipping are not paid yet.",
    below1: "Each euro spent to win a customer brings back less than one euro in that period. A longer period can change the answer, if customers really stay.",
  },
  "cust.subscription": {
    lifetime: "If 10% leave each month, a customer stays 1 ÷ 0.1 = 10 months on average. Some leave at once, others stay for years.",
    assume: "The formula uses one churn rate for ever. In real life, many people leave in the first months and the others stay longer.",
    ecom: "A buyer who orders nothing for three months has not cancelled and may come back. Without a real “end”, churn cannot be measured: follow cohorts.",
  },
  "bud.pnl": {
    net: "Marketing and products are already paid above operating profit. What remains is the cost of loans (interest) and tax.",
    which: "This line has paid everything the sales cause: products, shipping, fees and the ads. Gross profit forgets the ads, and net profit adds tax and loans.",
    cash: "Buying stock, a customer who pays late or a new machine can empty the bank account without changing the profit of the month.",
  },
  "bud.operating": {
    def: "It answers “how many cents of each euro of sales are left after the running costs?”. So sales go below the line.",
    "lever-def": "When sales grow, fixed costs do not, so more is left as profit. When sales fall, they stay too, and profit falls fast.",
    down: "The contribution of the lost sales disappears, but the fixed costs must still be paid. A small profit then loses much more than 10%.",
    compare: "€50k ÷ €1m = 5%; €30k ÷ €200k = 15%. A earns more in total because it is bigger, but B keeps more of each euro.",
  },
  "bud.marketing-budget": {
    td: "Management takes the forecast revenue and gives a share to marketing, for example 10%. It is quick, but it does not say what the money will bring.",
    bu: "Start from the need: customers × cost of one customer, plus the budget for loyalty and brand. A fixed share of revenue is the top-down way.",
    gap: "€30k are missing, and no spreadsheet can hide it. Show the three ways out and let management choose.",
    pct: "The same 10% can bring many customers in one company and few in the other. Compare what each euro brings: the CAC or the contribution.",
  },
  "bud.revenue-forecast": {
    kinds: "Last month and last quarter are measured. Next month has not happened, so its CAC is a supposition that you must explain.",
    compound: "The second 3% is also calculated on the growth of the first month: 1.03 × 1.03 = 1.0609. Adding 3% + 3% forgets this small part.",
    cut: "The customers you do not win this month will not come back in the next months. So the loss does not stop when the ads start again.",
    certain: "The forecast is true only if its suppositions are. Say what they are, and give a range, so nobody reads it as a promise.",
  },
  "bud.cost-forecast": {
    step: "One person can prepare 2,000 orders. At 2,001 you need a second person, and the cost jumps at once.",
    first: "Products, shipping, fees and staff all depend on how many orders you prepare. Without the volume, you cannot calculate them.",
    jump: "Two people can prepare 4,000 orders. The 100 orders above this limit need a third person, although orders grew by only 5%.",
    margin: "If contribution doubles and the rent stays the same, everything added goes to profit. Costs that jump (one more person) can reduce this effect.",
  },
  "bud.variance": {
    fav: "For a cost, spending more than planned takes profit away. For revenue, it is the opposite: more than planned is favourable.",
    base: "The budget is the plan you compare with, so it goes below the line: (actual − budget) ÷ budget.",
    good: "Search won customers more cheaply than the other channels. By spending less there, the shop saved some money and lost its best customers.",
    split: "10% fewer orders at a price 11% higher give almost the same revenue (0.90 × 1.11 ≈ 1). The total looks fine, but fewer customers are buying.",
  },
  "bud.allocation": {
    even: "Each euro wins the most customers where one customer costs the least. “Up to its limit” matters: the CAC rises when a channel is full.",
    value: "The ratio says how many euros come back for each euro spent. CAC alone ignores what the customers bring later.",
    cheap: "A customer who costs €10 and never comes back can bring less than one who costs €30 and buys every month.",
    cash: "For 14 months, the money is spent and not back yet. After 6 months, the shop cannot pay, even if the channel is good in the end.",
  },
  "bud.marginal": {
    def: "It is the price of the next customers only. Total spend ÷ total customers is the average CAC, which mixes the first and the last.",
    above: "The easiest customers come first. Each new group costs more, but the average still contains the cheap ones, so it rises more slowly.",
    stop: "The next customers cost €60 and bring €45: you lose €15 on each. The average of €30 describes customers you already have.",
    model: "To know what more budget brings, change the budget in some places and not in others. Platform reports also count sales that would happen anyway.",
  },
  "bud.scenarios": {
    def: "The calculations stay the same; only the suppositions change, and they must go together. So you know that a different result comes from them.",
    shared: "With one copy, a change is made once and every scenario follows. With three copies, you will forget one some day.",
    low: "The bad case is the useful one: decide now which costs to cut and which sign tells you to start. Hiding it does not make it less likely.",
    prob: "“Base” means the case the plan uses. Nobody measured its probability, unless somebody made that estimate and wrote it down.",
  },
  "bud.sensitivity": {
    def: "If you change two things at once, you cannot say which one moved the result. One at a time shows which supposition matters most.",
    be: "If you expect 1,000 orders and lose money below 950, a fall of only 5% is enough. The smaller this distance, the more you must check the figure.",
    rank: "The same 10% error costs three times more on orders than on advertising. So a better order forecast protects more profit.",
    vs: "A scenario answers “what if the year is bad?”, with everything that goes with it. Sensitivity answers “which figure must I check first?”.",
  },
  "bud.cash": {
    when: "A sale made today and paid in 30 days is revenue today, but cash next month. Cash looks only at the bank account.",
    formula: "Take what was in the account, add what came in, remove what went out. Revenue and costs are not always paid in the same month.",
    growth: "The ads are paid now, and the customers pay them back over 9 months. Growing faster first takes more cash.",
    stock: "The stock was paid in September, but it becomes a cost in the profit only when it is sold. Both figures are right: they do not measure the same moment.",
  },
  "stat.centre": {
    "median-def": "Put the values in order and take the one in the middle: half are below it, half are above. The most frequent value is the mode.",
    "mode-def": "You want the size that is sold most often. A mean size such as 39.7 does not exist in the shop.",
    outlier: "The mean adds every amount, so one huge order pulls it up. For the median, this order is only one more value at the end of the line.",
    budget: "Mean × number of days gives back the total. The median describes a normal day, but it ignores how big the big days are.",
  },
  "stat.quantiles": {
    p90: "It is a limit: 9 parcels out of 10 arrive in 6 days or less, and 1 out of 10 takes longer. It is not the average, and not the time of most parcels.",
    iqr: "It goes from Q1 (a quarter of the values are below) to Q3 (a quarter are above). Between the two, there is the middle half.",
    sla: "The average mixes many fast pages with a few very slow ones. P95 shows the time that the slowest 5% exceed, and these are the visitors who complain.",
    robust: "Quartiles depend on the place of each value in the line, not on its size. One more value at the end moves them by almost nothing.",
  },
  "stat.spread": {
    unit: "The variance is in euros squared, which nobody can picture. The square root brings it back to euros.",
    zero: "It measures how far the values are from their mean. Zero distance everywhere means that they are all the same, whatever the mean is.",
    plan: "Both take 5 days on average, but the second can often take 8. The safety stock covers the late deliveries, not the average ones.",
    same: "Days at 3, 3 and 3 have the same mean as days at 0, 3 and 6. The second campaign can lose money for a week.",
  },
  "stat.sample": {
    which: "A sample is a little less spread than the whole group, so you divide by n − 1 to correct it: 200 − 1 = 199. The 50,000 is not in the calculation.",
    param: "μ is the true mean of everybody, which you usually cannot see. x̄ is the mean of the people you asked: your best estimate of it.",
    large: "Dividing by 9,999 or by 10,000 gives almost the same result. The correction matters for small samples: with n = 5 it adds 25% to the variance.",
    all: "You want to describe last year, and you have all of it: nothing is missing. The same 12 months would be a sample if you wanted to describe other years.",
  },
  "stat.outliers": {
    rule: "Q1, Q3 and the IQR do not move when one value is huge. The mean and the SD do: the extreme value would move the limit that must find it.",
    skew: "A few very large orders pull the mean up but leave the median. On a chart, they make a long tail on the right.",
    remove: "The rule says “look at this value”, not “this value is wrong”. This order is real, and this client may be your best one.",
    bot: "Hundreds of visits of 0 seconds from one address are not people. Remove them and write down the rule, so that others can check it.",
  },
  "stat.probability": {
    given: "“Given mobile” means that you look only at mobile visitors. So they are the whole, and they go below the line.",
    indep: "If B happens, the probability of A does not change. Events that never happen together are the opposite: if one happens, the other cannot.",
    swap: "Fraud is rare. If there are 10 frauds and 1,000 orders with a new card, 8 of these orders are frauds: 0.8%, not 80%.",
    cause: "People who open the email were perhaps already interested. To see what the email changes, do not send it to a group chosen at random.",
  },
  "stat.binomial": {
    assume: "Each try has the same chance, and one result does not change the next. The model does not work if visitors influence each other.",
    mean: "5% of 400 is 20. It is the average result: one day you may see 15, another day 26.",
    zero: "Each call fails 9 times out of 10. Ten failures in a row: 0.9 × 0.9 × … (10 times) ≈ 0.35, about one time in three.",
    judge: "With 20 calls, 1 or 4 sales can come from the same talent. Look at more calls before you say that one is better.",
  },
  "stat.normal": {
    rule: "Remember three figures: 68% within 1 SD, 95% within 2 and 99.7% within 3.",
    z: "65 is 15 above the mean, and 15 is one and a half times the SD of 10. A z-score is a distance counted in SDs.",
    fit: "In a normal distribution, the mean and the median are almost equal. Here a few large orders pull the mean far above the median.",
    clt: "One visit is only yes or no. But if you take many groups of visits, their rates draw a normal curve: this is the central limit theorem.",
  },
  "stat.sampling": {
    bias: "The way people entered the sample is linked to what you measure, for example asking only happy customers. A bigger sample repeats the same error.",
    lln: "After ten bad results, the next one has the same chance as before. The bad results stay: they only weigh less and less among thousands of others.",
    big: "People who installed the app are not like the others. 50,000 of them describe app users very well, and the website badly.",
    early: "25 visitors at 12% is 3 purchases. With one purchase, the usual page would show 4%, so the difference is two people.",
  },
  "stat.standard-error": {
    what: "Take another sample and you get another mean. The standard error says how far these means are from each other; the SD does this for individuals.",
    sqrt: "The error is divided by the square root of the sample size, and √4 = 2. Twice the data divides it by only 1.4.",
    sd: "The SD describes how different the orders are, and more orders do not make customers more alike. Only your knowledge of the mean improves.",
    bias: "It measures only the part that comes from chance. If you asked the wrong people, a large sample gives a wrong answer very precisely.",
  },
  "stat.confidence": {
    meaning: "The 95% describes the method: repeat the study 100 times and about 95 intervals contain the true value. It says nothing about individual values.",
    width: "The width is divided by the square root of the sample size, and √4 = 2. This is why precise answers are expensive.",
    wald: "This formula needs enough purchases and enough non-purchases, about 10 of each. With only 2 purchases, its lower limit goes below zero.",
    overlap: "The true rate could be 2.1%, or three times that. If your plan works only at 4.2%, you do not know enough yet.",
  },
  "stat.correlation": {
    range: "r goes from −1 to 1. The sign gives the direction (one rises, the other falls), and 0.9 means that the points are close to a line.",
    linear: "r asks “are the points close to a straight line?”. A perfect U-shaped curve can give r = 0, so draw the points first.",
    third: "In December people buy more, and shops advertise more. A third cause that moves both figures is called a confounder.",
    prove: "People who choose the feature may already be the ones who spend more. If chance decides who gets it, the two groups are alike at the start.",
  },
  "exp.design": {
    why: "Age, habits, income: chance shares all of them between the groups, even what you did not think of. It does not make the two sizes exactly equal.",
    unit: "It is the thing that chance puts in A or in B. Then count one result for each of them, not one for each visit.",
    contam: "If people of the control group use the code, both groups receive the change. They become more alike, and the effect looks smaller than it is.",
    sessions: "Ten visits of one person are not ten people. Counting them as ten makes the result look more certain than it is.",
  },
  "exp.metrics": {
    primary: "With 20 metrics and no real effect, about one is significant by chance. Choosing it afterwards is choosing luck.",
    rel: "The rate gains 0.5 points, and 0.5 ÷ 2 = 25% of the old rate. “0.5” is the absolute lift, and it is written in points.",
    guard: "A guardrail is a limit you promised not to cross. More sales today may cost you subscribers for months: study this before you decide.",
    base: "50% of 0.1% is 0.05 points: 5 more orders for 10,000 visitors. A large percentage of a tiny rate can still be small.",
  },
  "exp.hypotheses": {
    h0: "You start by supposing that nothing changes. Then the test asks whether your data would be surprising in that case.",
    mde: "It depends on the traffic and the duration you planned, so you know it before the test. Smaller effects exist, but this test will often miss them.",
    small: "The test can see +20%, and you hope for +5%: it will probably show nothing even if you are right. A lower α makes it even harder.",
    stop: "The result goes up and down every day. If you stop on a good day, you often keep a result that was only luck.",
  },
  "exp.significance": {
    def: "It starts from “there is no effect” and asks how often chance alone gives a result like yours or stronger. It is not the chance that you are right.",
    t1: "It is a false alarm: the test announces an effect, but there is none. Missing a real effect is the type II error.",
    ns: "The test did not see an effect; it did not prove that there is none. A small test misses many real effects.",
    border: "Both say almost the same thing. The 5% line is a rule that people chose: nothing special happens between 0.049 and 0.051.",
  },
  "exp.ztest": {
    pool: "The test supposes that A and B have the same rate. If so, all the visitors together give the best estimate of this rate.",
    cond: "The normal curve is a good picture only with enough successes and enough failures. With 30 users and 1 purchase, use Fisher's test.",
    zero: "Zero is inside the interval, but so is +1.4 points. The test cannot say “no effect”, and it cannot say “it works”.",
    bounds: "0.05 × €200k = €10k and 0.15 × €200k = €30k. If the change costs €50k a year, it loses money although it is significant.",
  },
  "exp.power": {
    def: "It answers “if the effect is real, how often will this test find it?”. You choose it before the test, often 80%.",
    half: "The sample depends on the square of the effect: half the effect needs 2² = 4 times the users. Twice as many is the usual mistake.",
    post: "A result that is not significant always gives a low “observed power”, so you learn nothing new. The interval tells you which effects are still possible.",
    winner: "A small test sees only very big results. So when it finds one, luck has probably helped, and the next test will often show less.",
  },
  "exp.fisher": {
    when: "The z-test uses a curve that is close to the truth only with enough cases. Fisher counts every possible table, so it is right with small numbers too.",
    dist: "It keeps the totals of the table and asks: how many ways can chance share the purchases between A and B? This is the hypergeometric distribution.",
    power: "“Exact” describes the calculation of the p-value, not the strength of the test. With 12 people in each group, even a large effect is often missed.",
    conv: "There is more than one way to count “results at least as extreme” on both sides. Write which method you used, and do not choose after seeing the result.",
  },
  "exp.business": {
    diff: "The test compares your data with a world where nothing changes. It does not say how big the effect is, or whether it pays its cost.",
    big: "With enough users, a test sees even a tiny change. +0.01 points is 1 more order for 10,000 visitors: calculate its value first.",
    range: "The worst value of the interval still earns money. A more precise figure would not change your decision, so there is no reason to wait.",
    mixed: "It will probably win, but it can lose €50k. Say both, then offer a way to learn more before you risk everything.",
  },
  "exp.peeking": {
    peek: "Each look is another chance to be wrong. If you look every day for weeks, false alarms happen much more often than 5% of the time.",
    bonf: "Share the 5% between the 5 comparisons: 5% ÷ 5 = 1% each. Then the risk of a false alarm in all of them together stays under 5%.",
    segment: "If you cut the results into 20 groups, one of them often wins by chance. It is a good idea to test, not a result.",
    dash: "Look for errors and for damage, and stop if something breaks. But do not stop because you like the result.",
  },
  "exp.srm": {
    srm: "You planned 50/50 and got 52/48 with many users: chance alone almost never does this. Something puts people in the wrong group, or loses them.",
    novel: "People click because the button is new, not because it is better. Look at the effect again after a few weeks.",
    action: "If users are missing from one group, the two groups are not alike any more. The 8% may come from that, and changing the weights does not bring them back.",
    funnel: "The people who reach step 3 are no longer the same in A and in B. Count everyone who entered the test, including those who left early.",
  },
  "exp.holdout": {
    what: "These people live the same period without the campaign. The difference between the groups is what the campaign really adds.",
    iroas: "Only the revenue that would not exist without the campaign counts. Attributed revenue also contains customers who would have bought anyway.",
    retarget: "These ads follow people who were already going to buy. Each euro adds €1.20 of sales; the rest of the 8 would have come without them.",
    corr: "The shop often sends this email to its best customers, who spend more anyway. Even a large difference does not show what the email did.",
  },
  "ana.attribution": {
    last: "A customer sees a video, reads an email, then clicks an ad and buys: the ad gets everything. The two others get nothing, even if they helped.",
    causal: "Compare people or regions with and without the ads. An attribution rule only shares sales that already happened.",
    brand: "Somebody who types your name already wants you, thanks to something else. Stop these ads in some regions and see whether sales fall.",
    models: "The customers did the same things in both cases; only the rule for sharing changed. To know what a channel brings, run a test.",
  },
  "ana.regression": {
    slope: "If b = 3, then y is 3 higher on average when x is 1 higher. The value of y when x = 0 is a.",
    r2: "The points are close to the line, so x and y move together. This does not say that x causes y, and a prediction can still be wrong.",
    extrap: "You saw nothing above €20k. The effect of advertising often gets weaker there, and the line cannot know it.",
    confound: "Sales rose with the spend and with the season at the same time. The slope gives the whole rise to the spend, so it is too high.",
  },
  "ana.mmm": {
    adstock: "Somebody sees the ad today and buys in two weeks. So the model lets a part of the advertising count in the next weeks.",
    sat: "The first euros reach the most interested people. The next ones reach the same people again, or less interested ones: they still work, but less.",
    collin: "If both always rise together, nothing in the data shows which one worked. Change one without the other to find out.",
    calib: "The model looks at the past, where many things move at once. A real test in one region tells you whether its figure is right.",
  },
  "ana.geo": {
    when: "You cannot show a TV ad to one neighbour and not to the other. So chance chooses regions, not people.",
    ref: "If two regions already moved together before the test, a difference during the test comes from the campaign. If not, you cannot compare them.",
    contam: "People of the control city see the campaign on their way to work. Their sales rise too, so the difference looks smaller than the real effect.",
    prepost: "Sales rise in December everywhere. If the control regions gained 12%, the campaign added about 3 points, not 15.",
  },
  "ana.rfm": {
    r: "R is for recency: the number of days since the last order. F is how often the customer buys, M is how much.",
    desc: "It sorts customers by what they did. It does not say why they did it, or what they will do next.",
    risk: "They used to buy often and have stopped: something changed, and they can still come back. Keep some of them without the offer, to see if it works.",
    loyal: "Someone who was going to pay €50 now pays €40, and you lose €10. A group without the discount shows who needed it.",
  },
  "ana.forecast": {
    seasonal: "It copies the same month of the year before, so it keeps the season. November is more recent, but it does not look like December.",
    split: "In real life, you never know the future when you forecast. Random days would let the model learn from what happens after.",
    leak: "On Friday, nobody knows the final calendar. The model looks very good in the test, then fails when the information is missing.",
    mape: "MAPE divides the error by the real sales. With 1 sale, an error of 2 units is 200%; with 0 sales, you cannot divide. Use the error in units (MAE).",
  },
  "exec.dashboard": {
    start: "Ask first “what will we decide with this page?”. A figure that changes no decision only hides the others.",
    lead: "Fewer new subscribers this month mean less revenue in the next ones. You see it early, when you can still act.",
    vanity: "They say how long the money will last, and how fast it goes. Followers and visits can rise until the day the account is empty.",
    missing: "Spend grew much faster than revenue, so each euro brings less. Look at what is left after costs, and at which sales the ads really caused.",
  },
  "exec.allocation": {
    tradeoff: "The ads are paid now, and new customers bring their contribution over the next months. So a good plan can first look bad.",
    constraint: "First remove every plan that breaks the limit, then choose the best of the others. A great plan that empties the account is not a plan.",
    horizon: "One quarter shows the cost, the next ones show the return. The board needs both to accept the first one.",
    none: "Every choice now breaks something, and this is not yours to decide alone. Say how much is missing and what each way out costs.",
  },
  "exec.risk": {
    ev: "Multiply each result by its probability, then add: 50% of €100 and 50% of €0 give €50. It may be a value that never happens.",
    voi: "If you would do the same thing whatever the answer is, the study is worth nothing, even if it is cheap.",
    downside: "The average is useful if you can play many times. A company that closes after one bad result does not play again.",
    probs: "“About 60%, because two similar launches worked” can be discussed. “61.37%” looks measured, and nobody measured it.",
  },
  "exec.reporting": {
    first: "Many readers stop after the first lines. Say what you found and what you want from them; the method can come later.",
    axis: "We compare bars by their length. If the axis starts at 90, a bar of 100 looks twice as long as a bar of 95.",
    bad: "Your reader will find it anyway, and will ask why you hid it. With the cause and a proposal, the talk is about what to do.",
    uncert: "One precise number promises something you do not know. A range lets the reader prepare for the low case too.",
  },
  "exec.decision": {
    quality: "You can decide well and be unlucky, or decide badly and be lucky. Judge what was known on the day, not what happened later.",
    record: "Once we know the end, we all believe that we knew it from the start. The note shows what you really thought.",
    luck: "The same launch could have lost everything. If you repeat the method because it worked once, you will pay for it one day.",
    review: "If you mix them, you blame good decisions and copy lucky ones. Ask “was it a good choice?”, then “what did chance do?”.",
  },
  // The answers are mixed on the screen: never name one by its place.
  "exec.question": {
    share: "“Out of a hundred” is what the word percent means. So divide the buyers by the visitors, and the answer is a share.",
    answer: "It gives the figure, the unit and what is counted. “Our CAC is 30” hides the unit and the costs, and “around 30” invites a discussion.",
  },
  "exec.goals": {
    value: "Only a part of the €10,000 is likely: 10,000 × 0.20 = €2,000. It takes 4 weeks, so 2,000 ÷ 4 = €500 for one week of work.",
    result: "It has a start, an end, and anybody can check it. Sending newsletters is an action, and “the shop that people love” is an objective without a measure.",
  },
};

// The right answer of version 3 repeated the mistake that the lesson on
// p-values corrects: significance is not the probability of an effect.
export const RIGHT_V4 = {
  "exp.business": { diff: "Whether the data would be surprising with no effect" },
};
