// Why the option that was ticked is wrong. The correction explains the right
// answer; this explains the learner's own choice. Only the text shown after a
// mistake: the exercise, the grading and the reference do not change.
//
// exercise id -> [[start of the option, reason], …]. An option that is right in
// some cases says why it is wrong when it is.

export const WHY_NOT = {
  "math.headline": [["Up ", "Points and percent are not the same measure. Points are the difference between the two rates; the percent compares this difference with the starting rate."]],
  "fin.break-even-ads": [
    ["Yes", "The orders sold are below the number needed: the contribution does not cover the fixed costs and the ads."],
    ["No", "The orders sold reach the number needed: the contribution covers the fixed costs and the ads."],
  ],
  "acq.cpc-cpa": [
    ["€0", "A CPA of €0 would mean that conversions were free. Here the money was spent, and there was no conversion to divide it by."],
    ["€", "That would be the cost of one conversion. There was none, so there is nothing to divide by."],
  ],
  "acq.paid-blended": [
    ["Paid-media CAC", "Here the free customers weigh more than the other marketing costs: spreading everything over all customers gives the lower figure."],
    ["Blended CAC", "Here the other marketing costs weigh more than the free customers: the blended figure is the higher one."],
  ],
  "acq.double": [
    ["The shop's accounts miss", "The accounts are the reference: they count each order once. The platforms are the ones that count an order twice."],
    ["The shop's accounts include VAT", "VAT would make the shop's total larger, not smaller than A + B."],
  ],
  "acq.be-roas": [
    ["Yes", "The reported ROAS is below break-even: each euro of ads brings back less than one euro of contribution."],
    ["No", "The reported ROAS reaches break-even: the contribution pays for the ads."],
  ],
  "acq.max-cac": [
    ["Yes", "The CAC is higher than the contribution of the first order: each new customer starts with a loss."],
    ["No", "The CAC is not higher than the contribution of the first order, so this strict rule is respected."],
  ],
  "acq.incremental": [
    ["The attributed CPA", "Some of these orders would have happened without the ads. Counting them makes the ads look cheaper than they are."],
    ["Neither", "CTR counts clicks. It does not say whether the ads brought orders, nor at what cost."],
  ],
  "cust.driver": [
    ["More customers", "Compare the three changes in percent: another one is larger than the change in customers."],
    ["More orders per customer", "Compare the three changes in percent: another one is larger than the change in frequency."],
    ["Bigger orders", "Compare the three changes in percent: another one is larger than the change in AOV."],
  ],
  "cust.cohort-compare": [
    ["The discount cohort", "It is ahead in month 1 only. Later months show who keeps buying, and it falls behind."],
    ["Neither", "Read the last month of the table: the two cohorts are not at the same level."],
  ],
  "cust.ltv-contribution": [
    ["The revenue LTV", "Part of this revenue pays for the products and their delivery. It is not available to pay the CAC back."],
    ["Either", "The revenue LTV is several times larger, so its ratio to CAC is several times larger too."],
  ],
  "cust.ltv-cac": [
    ["Euros of profit", "The LTV here is contribution: fixed costs are not paid yet, so it is not profit."],
    ["Number of years", "Both figures are in euros, so the ratio is a number of euros per euro. It is not a duration."],
  ],
  "cust.optimistic": [
    ["Yes: the plan", "The plan rests on the hoped-for retention. The real cohort gives less, and buying more customers does not make them stay longer."],
    ["Yes: CAC is low", "A CAC is low or high only next to what a customer brings. Here a customer brings less than the CAC."],
  ],
  "bud.pnl-net": [
    ["Net profit", "Interest and tax are in it. Marketing does not decide them, so the figure can move without any change in marketing."],
    ["Revenue", "Revenue ignores what the products cost. It can grow while each order loses money."],
  ],
  "bud.budget-bottomup": [
    ["Enough", "The budget from above is smaller than what the target costs."],
    ["Not enough", "The budget from above covers what the target costs."],
  ],
  "bud.variance": [
    ["Favourable", "More was spent than planned. For a cost, a positive variance lowers the profit."],
    ["Unfavourable", "Less was spent than planned. For a cost, a negative variance raises the profit."],
  ],
  "bud.allocation-value": [
    ["Channel A", "It brings more customers, but each one is worth less. Compare the LTV received per euro spent."],
    ["Both", "Equal shares put money in the channel that returns less per euro. Spreading can be a choice, but it does not come from these figures."],
  ],
  "bud.sensitivity": [
    ["Advertising", "How fast a cost can be changed is another question. Here, compare the euros lost: the change in advertising costs less than the change in orders."],
    ["Orders or AOV", "Compare the euros lost: here the change in advertising costs more."],
  ],
  "bud.cash-profit": [
    ["Always", "The money goes out first and comes back month by month. A profitable customer is also paid for in advance."],
    ["Never", "Here the money comes back within the horizon. Growth uses cash for a time, not for ever."],
  ],
  "stat.centre": [
    ["The mean", "It does use every value, and this is the problem here: one viral day moves it far from an ordinary day."],
    ["Neither", "Most of the days are close to each other. The value in the middle describes them well."],
  ],
  "stat.percentile": [
    ["The average parcel", "“Half of them take longer” describes the median. Here only about one parcel in ten takes longer."],
    ["90% of parcels", "They arrive within this time, not at exactly this time: most of them are faster."],
  ],
  "stat.spread": [
    ["Both the same", "The mean tells how much is sold over the week. The stock must also cover the best day, which depends on the spread."],
    ["B:", "It also sells less on bad days: the total is the same. Large swings make the stock harder to plan."],
  ],
  "stat.which": [
    ["Population", "Read who the figures are for: they are used to say something about a larger group, so they are a sample."],
    ["Sample", "Everyone of interest was measured. Nothing larger is estimated, so this is the population."],
  ],
  "stat.skew": [
    ["Left-skewed", "Very small spenders would pull the mean below the median. Here the mean is above."],
    ["Symmetric", "In a symmetric distribution, the mean and the median are close. Here the gap is large."],
  ],
  "stat.independence": [
    ["Yes", "Independent would mean the same share of buyers among openers as among everyone. The two shares are different."],
    ["No", "The share of buyers among openers is the same as among everyone: knowing that someone opened changes nothing."],
  ],
  "stat.bias": [
    ["The sample was too small", "A larger survey of the same people would give the same error, only with more confidence."],
    ["Satisfaction", "An opinion can be measured with a scale. The problem is who was asked."],
  ],
  "stat.lln": [
    ["The page gets better", "The true rate stays the same during the whole chart. What changes is how close the observed rate is to it."],
    ["Early visitors", "Every visitor has the same chance in this simulation. A few visitors are enough to make the rate jump."],
  ],
  "stat.se-mean": [
    ["The standard error", "It describes how precise the mean is. It shrinks with more orders, while the orders stay as different as before."],
    ["Both", "They answer two questions: the standard deviation is about the orders, the standard error about their mean."],
  ],
  "stat.ci": [
    ["There is a 95%", "A very common reading, but this interval is already calculated: the true rate is in it or not. The 95% is how often the method succeeds over many samples."],
    ["95% of the visitors", "A visitor buys or does not buy: visitors have no rate. The interval is about the rate of the whole page."],
  ],
  "stat.correlation": [
    ["Nothing", "The two series do move together, and this is information. It is only not enough to name the cause."],
    ["That each euro", "r measures how closely two series move together. It is neither an amount per euro nor a proof of cause."],
  ],
  "stat.selection": [
    ["Yes: such a large", "The size of the difference does not say where it comes from. The people who installed the app were different before."],
    ["Yes, as long as", "More customers make the difference more precise. They do not remove the way each customer chose a group."],
  ],
  "exp.unit": [
    ["Page views", "The same person would see one version, then the other. The groups would no longer be separate."],
    ["Sessions", "Someone who comes back starts a new session, and could then get the other version."],
    ["Users", "Read what receives the change. An email goes to a recipient, who may have no account. A TV campaign reaches a whole region, where people cannot be split."],
    ["Recipients", "Recipients are for something that is sent, such as an email. Read who or what receives the change here."],
  ],
  "exp.allocation": [
    ["So that the test ends", "Random assignment does not reduce the number of users needed. It makes the comparison fair."],
    ["So that both groups", "Sizes can differ, on purpose or by chance. What matters is that nobody chooses who goes where."],
  ],
  "exp.guardrail": [
    ["Yes", "The guardrail moved by more than the limit set before the test. A better primary metric does not cancel that."],
    ["No", "The guardrail stayed within the limit set before the test."],
  ],
  "exp.mde": [["Yes", "The number of users is fixed in this plan, and it can only detect larger effects. A smaller one would often be missed."]],
  "exp.duration": [
    ["Analyse every day", "Each look is a new chance to cross the limit by luck. Stopping at the first one makes false wins much more frequent."],
    ["Stop when the trend", "A calm curve can be calm by chance, and the eye chooses the moment it likes. The date has to be chosen before."],
  ],
  "exp.pvalues": [
    ["The treatment improves", "A p-value is not the size of the effect. A tiny effect can have a small p-value with many users."],
    ["There is a 97%", "This turns the sentence around. The p-value supposes that there is no difference; it cannot give the chance that the treatment works."],
    ["There is a 3%", "This turns the sentence around. The p-value starts from “no difference” and describes the data, not the chance that this idea is true."],
  ],
  "exp.ztest": [
    ["Yes", "Compare |z| with 1.96: it does not go past it."],
    ["No", "Compare |z| with 1.96: it goes past it."],
  ],
  "exp.newcombe": [
    ["Yes", "Look at the signs of the two bounds: they are the same, so 0 is outside."],
    ["No", "Look at the signs of the two bounds: one is negative and the other positive, so 0 is inside."],
  ],
  "exp.n": [
    ["Fewer users", "It is the opposite: a small effect is harder to tell from chance, so it needs more users."],
    ["The same", "The lift is in the formula, squared and under the division: a smaller lift gives a larger number."],
  ],
  "exp.power-read": [
    ["It proves", "No test proves that there is no effect. It may only have been too small to see it."],
    ["It shows", "A test is well designed before it starts. This figure is calculated from the result, so it cannot judge the design."],
  ],
  "exp.which-test": [
    ["Fisher", "The smallest of the four counts is at least 10, so the z-test can be used. Remember the people who did not convert."],
    ["Two-proportion", "One of the four counts is below 10. Remember to look at every count, not only at the totals."],
  ],
  "exp.peek": [
    ["Use a smaller sample", "The number of looks is the problem, not the number of users. A smaller sample also detects less."],
    ["Look more often", "Each look adds a chance of a false win. More looks make it worse."],
  ],
  "exp.srm": [
    ["No", "Such a gap would almost never come from chance. Something put the users in the wrong place, and the results cannot be read yet."],
    ["Yes", "This gap is one that chance produces often. Nothing here says that the assignment is broken."],
  ],
  "exp.novelty": [
    ["A broken test", "An effect can change with time: people get used to a new page. The regular fall is the clue."],
    ["Seasonality", "Both groups live the same weeks. A better week raises both, and the lift compares them with each other."],
  ],
  "ana.attribution": [
    ["Yes: linear", "Counting every contact is still a rule for sharing. Nobody knows which orders would have come without them."],
    ["Yes: last-click", "The last ad may only be the last thing seen before an order that was already decided."],
  ],
  "ana.regression": [
    ["Yes, as long as", "R² describes the weeks observed. It says nothing about a spend that was never tried."],
    ["Yes: the line", "The drawing continues, but customers do not have to follow it: ads usually bring less and less as the spend grows."],
  ],
  "ana.r2": [
    ["It makes the slope causal", "Deciding both together is exactly the problem: the sale and the spend rise in the same weeks, and cannot be told apart."],
    ["None", "A high R² says that the points are close to the line. It does not say what moved them."],
  ],
  "ana.geo-design": [
    ["Use national TV", "The control regions would see the campaign too, and there would be nothing left to compare with."],
    ["Choose neighbouring", "People travel and share local media between neighbouring cities: the control would receive part of the campaign."],
  ],
  "ana.forecast": [["Naive", "Compare the two mean errors: this one is larger. It repeats September, and does not know that the end of the year is busier."]],
  "ana.leakage": [
    ["None", "They may represent the year better, but the model then learns from the future, which nobody has on the day of the forecast."],
    ["The test set", "Its size can be chosen freely with both methods. The order of the weeks is the problem."],
  ],
  "exec.kpi": [["", "Ask what the leaders would decide with this figure. It can move without saying whether the objective is reached and paid for."]],
  "exec.missing": [
    ["Website sessions", "They would describe the traffic, not whether the extra spend earned money."],
    ["The number of campaigns", "This describes how the money was spent. The slide claims a result, and this does not test it."],
    ["The office costs", "They do not depend on the ads, so they do not help to judge them."],
  ],
  "exec.ev": [
    ["A:", "Check the two conditions of A: the worst case must be bearable, and the expected value higher. One of them fails."],
    ["B:", "Check both conditions of A: its worst case is bearable here, and its expected value is higher."],
  ],
  "exec.tree": [
    ["Leave them out", "The board would see one figure and miss the loss that may come with it."],
    ["As measured facts", "Using a number in a calculation does not make it measured. The team chose these probabilities."],
  ],
  "exec.voi": [
    ["Yes", "Compare the value of the information with its cost: here it costs more."],
    ["No", "Compare the value of the information with its cost: here it is worth more."],
  ],
  "exec.headline": [
    ["Many metrics", "The reader still has to find the message alone, in the charts."],
    ["Q", "This is the title of a file. It says what the page is about, not what happened."],
    ["Everything is on track", "The result is below the plan. This sentence hides the point that needs a decision."],
  ],
  "exec.chart": [
    ["Remove the axis labels", "The bars would still be out of proportion, and nobody could notice it any more."],
    ["Use 3D bars", "Depth makes the lengths harder to compare, and the axis is still cut."],
  ],
  "exec.quality": [
    ["A great decision", "This judges by the result. The same choice could have ended badly; look at what was known before."],
    ["Impossible to judge", "What was known, the options and the risk are already there to be judged. The next results add luck, good or bad."],
    ["A bad decision", "This judges by the result. The expected value was good and the risk was known; the bad case simply happened."],
  ],
  "mission.qbr.channels": [
    ["Search", "Divide its LTV by its CAC: a customer brings more in 12 months than they cost. Below 1 means the reverse."],
    ["Affiliates", "Its customers cost more than those of Search, but they also bring more: LTV ÷ CAC stays above 1."],
    ["None", "Divide the LTV by the CAC for each channel. One of them costs more for a customer than this customer brings."],
  ],
  "mission.qbr.margin": [
    ["Both", "New customers are not enough: compare what each extra one costs with what they bring in 12 months, the LTV."],
    ["Only Search", "Search is cheap on average (€30), but this block costs €50 for each customer, more than the €46 they bring."],
    ["Only Social", "This money is spent again every month. Each of its last customers costs €50 and brings €38."],
  ],
  "mission.delivery.limit": [
    ["The table and 2 lamps only", "It does keep its result. Look also for an order that already pays delivery today: the new limit changes nothing for it."],
    ["None of them", "The limit changes an order only between €50 and €130 of products. Look for the orders outside."],
  ],
  "mission.delivery.leave": [
    ["The shop earns €1,200 less", "This is what the shop sells less. Ask what these orders bring once the table, the parcel and the fee are paid."],
    ["The shop earns €54 less", "Each of these orders loses money today. Without them, the loss goes away."],
  ],
  "mission.delivery.compare": [
    ["€50", "Compare your two results with €933.94, the result of today: one new limit at least does better."],
    ["€200", "It is the best limit if every customer stays. With 40% who leave, compare your two results again."],
  ],
  "mission.seo.report": [
    ["The shop is easy to find", "Look at the positions of the three products: a new customer rarely goes that far down the results."],
    ["The clicks come from the best positions", "The only good position is for the name of the shop. The people who type it already know the shop."],
    ["The table brings the most clicks", "It is shown the most, but at position 14: compare the clicks of the four lines."],
  ],
  "mission.seo.orders": [
    ["The lamp", "It is shown less often, but it can reach a better position, and each order brings money."],
    ["The shelves", "This is why the work is useful: they start low, and they bring the most euros once they rise."],
  ],
  "mission.proof.rise": [
    ["The position of each page", "It would explain how the page rose. It would not say what would have happened without the work."],
    ["The clicks with the name", "They are left out on purpose: people who type this name already know the shop."],
    ["The number of words", "This is what the agency did, not what the shop received."],
  ],
  "mission.proof.due": [
    ["The work succeeded", "The pages nobody touched rose by 50% in the same months. Compare the lamp with them."],
    ["It lost clicks", "It has 190 clicks, and about 180 were expected without the work. Nothing was lost."],
    ["Nothing yet", "The work is ten months old, and the page of the shelves rose in the same time."],
  ],
  "mission.proof.next": [
    ["The shop must continue", "This money is spent in both cases. Continuing does not bring it back, and it costs more each month."],
    ["Add it to the price", "The new page costs €400, not more. What was paid before is the same if the shop says no."],
    ["Divide it by the months", "A smaller figure each month is still money already spent. It does not change with the decision."],
  ],
  "mission.openday.channels": [
    ["The café is the best", "It has the best rate. It brought 26 people, and the newsletter 90."],
    ["The group is useless", "Its rate is low, and it still brought 24 people for one shared link."],
    ["The three places", "The page is the same, and the people are not: 5% of the visits in one place, 52% in another."],
  ],
  "mission.openday.came": [
    ["Fewer people came", "91 people came, and 60 last year. The share fell, not the number."],
    ["The share fell by 10%", "It fell by 10 points, from 75% to 65%. And the number of visitors grew, as there were many more bookings."],
    ["Nothing changed", "More people booked, but 75% of them came last year and 65% this year."],
  ],
  "mission.openday.spent": [
    ["People who bought", "The question is about each visitor, buyer or not. Leaving some out would make the average even higher."],
    ["The morning is", "One day cannot show that. And both halves count in the sales."],
    ["An average must", "Rounding changes some cents. Here the gap is €1.50."],
  ],
  "mission.openday.again": [
    ["Every month", "€27.60 is left, and the same people will not come twelve times. With fewer than 84 visitors, each day loses money."],
    ["Never again", "The day paid for itself, and one message could bring 14 more people. That is worth a second try."],
    ["Pay to share", "The group has the lowest rate, 5%. Bring the 49 people who already had a place first: it is free."],
  ],
  "mission.advert.first": [
    ["Yes, clicks at this price", "Rare or not, 333 of these clicks sold one lamp. They cost €83 for a lamp that leaves €11."],
    ["No, a good click costs", "There is no such limit. Some shops win with clicks at €3, as their page sells and their products leave more."],
    ["Buy more clicks", "Each lamp costs €83 of advert. More of the same clicks is a larger loss."],
  ],
  "mission.advert.page": [
    ["The new page does not work", "It sells 20 lamps when the old one sells 3, with the same clicks. The page works; the clicks cost too much."],
    ["The new page earns seven", "It sells about seven times more lamps. But this half still loses €30, so it earns nothing yet."],
    ["Nothing: 20 lamps", "Few lamps leave a doubt on the exact rate. But chance alone almost never gives 3 on one side and 20 on the other."],
  ],
  "mission.advert.words": [
    ["Put all the money", "Only so many people type the name of the shop each week. And would they have bought without the advert? It is the next step."],
    ["Stop the whole advert", "The total hides two lines that bring money and one that loses €189. Stop the one that loses."],
    ["Pay more for each click", "One of the three searches loses money already. Paying more would only make it worse."],
  ],
  "mission.advert.name": [
    ["It is the best line", "The tool counts the lamps that came by the advert. When it was stopped, 20 people bought anyway."],
    ["It adds nothing at all", "There were 3 more lamps with it. It is little, and one week proves neither 3 nor zero."],
    ["It takes customers", "People moved from the free result to the advert, but these lamps were still sold. The advert costs €30, and not €198."],
  ],
  "mission.price.lose": [
    ["Because January is a good", "The figures use an ordinary month. The season is not the reason."],
    ["Because the owner wants", "Choosing a comparison because it helps your idea is the mistake to avoid. Here, there is a better reason."],
    ["Because the figures of today", "They are known: €16 for a lamp, €8,000 for the month."],
  ],
  "mission.price.trial": [
    ["The price costs 17%", "The south lost 8% too, and its price did not change. That part is the season."],
    ["The price costs exactly", "Taking the season out is right. But these are a few hundred lamps: “exactly” is too strong."],
    ["The trial proves nothing", "Two regions differ, but you compare each one with itself. The trial says something, with a doubt."],
  ],
  "mission.price.month": [
    ["Keep €40", "Revenue falls by €200, and the 50 lamps that are not sold do not cost anything either: €1,150 more is left."],
    ["Raise it to €50", "Nothing was tried at €50. The trial says something about €44 only."],
    ["Wait for a trial", "A small shop will not get one, and each month at €40 costs about €1,150. This decision can be undone."],
  ],
  "mission.answers.asked": [
    ["An answer that names a competitor", "It is a normal answer to a buyer. What matters is that the shop is in it or not."],
    ["Ten answers", "Ten is rather few, as each answer is drawn again. The fault is in two of the questions."],
    ["The assistant knows", "Nothing shows that. The two groups differ by their questions, whoever asks them."],
  ],
  "mission.answers.chance": [
    ["The shop is becoming", "43% is the growth from 14 to 20 answers. With so few, chance can do it: zero is inside the interval."],
    ["Assistants do not know", "They name the shop in 7% to 10% of the answers, for questions that do not name it."],
    ["The method is wrong", "Two draws from the same bag differ too. This is why you need an interval, and several months."],
  ],
  "mission.answers.brings": [
    ["Assistants already", "One visit leaves more, but there are few: €66 in the month, and €1,320 for the search engines."],
    ["Visits from assistants", "Each one leaves €0.55, more than a visit from search. They are only few."],
    ["Search engines should", "They leave €1,320 a month, twenty times more. A lower value for one visit does not change that."],
  ],
  "mission.answers.price": [
    ["Yes for one year", "A channel can grow without this subscription. Today, its visits must be multiplied by seven to pay for it."],
    ["Yes, if it promises", "The agency does not decide what an assistant answers, and it can choose easy questions."],
    ["No, and block", "These visits cost nothing and leave €66 a month. Blocking them loses that, and saves nothing."],
  ],
  "mission.basket.order": [
    ["It leaves the November", "The November median counts all the 401 orders. The order of the restaurant is one of them."],
    ["It is always lower", "It is lower here. With a few very small orders, it would be higher than the average."],
    ["The restaurant paid", "The day of the payment does not matter: the order is in the table."],
  ],
  "mission.basket.chance": [
    ["The average order rose", "€2 is what these two months show. The interval says that the real change may be larger, or even a fall."],
    ["The average order did not", "Zero is one of the possible values, and so is €6. This interval proves neither."],
    ["95% of the customers", "The interval speaks about the average, and not about each customer. Single orders vary much more: €30."],
  ],
  "mission.basket.visitor": [
    ["The block works", "Those who order spend 20% more, and fewer people order. A visitor does not bring more."],
    ["The block makes the shop lose", "The gap is 2 cents for a visitor, and 20 orders can be chance. Nothing is proved."],
    ["The groups cannot", "The number of orders is a result of the block, and not a fault of the test. The visitors were chosen at random, and there are as many in each group."],
  ],
  "mission.basket.worth": [
    ["Sign: such", "It may be there, or not: nothing that you measured shows it. €600 is a real cost."],
    ["Run the test", "In 13 years, the shop, the products and the visitors will all be different. The answer would have no use."],
    ["Look at the average", "One large order moves it by several euros. It cannot show a gain of 2.5 cents for a visitor."],
  ],
  "mission.claims.sum": [
    ["Yes: the one", "It met the most customers. That is what its report says, and it is true."],
    ["Yes: all three", "Every order they claim is in the list of the company. Some are only claimed twice."],
    ["No: the company", "The 3,000 orders were sent. It is the sum of the reports that is too high."],
  ],
  "mission.claims.rules": [
    ["Equal shares", "It is fair between teams. A customer who would have come anyway is still shared out."],
    ["The last channel", "It is the closest in time. Someone who types the name of the company had often decided before."],
    ["The average", "Two rules that share credit give a third rule that shares credit."],
  ],
  "mission.claims.off": [
    ["Customers who came back", "The report counts orders. Two orders of one customer are two real orders."],
    ["Orders invented", "They are in the list of the company: people clicked, then ordered."],
    ["Customers of the other", "Many met another channel first, and 500 met only search. The test says that most of them come without this advert."],
  ],
  "mission.claims.decide": [
    ["Stop both", "Social leaves money even at its lowest value. Stopping it costs the company something each month."],
    ["Move the money", "This compares claims. In the test, search brings four times fewer extra orders than social."],
    ["Keep both", "Search loses money even at its highest value. Growth elsewhere does not pay for it."],
  ],
  "mission.drafts.read": [
    ["Keep it", "A figure is a statement of fact. If the shop cannot show it, it misleads the people who read it."],
    ["Ask the assistant", "It has only received the sheet. It would answer in the same confident way, without any new fact."],
    ["Write “loved by many", "Softer words say the same thing without proof. Nothing in the sheet speaks about customers."],
  ],
  "mission.drafts.trial": [
    ["Exactly", "Another trial would give another count. It is an idea of the size, not a fixed number."],
    ["Fewer will be wrong", "The trial taught the shop something, not the assistant: it writes the next drafts in the same way."],
    ["Nothing, because", "Real cases, checked one by one, do give an idea. It is only not exact."],
  ],
  "mission.drafts.skip": [
    ["The minutes that", "The assistant writes in the background, and nobody waits for it. This changes almost nothing."],
    ["The price of the", "It is the same with or without the check, so it does not change the decision."],
    ["The pages that nobody", "A page without visits makes few returns. This would make the problem smaller, not more serious."],
  ],
  "acq.creator-views": [
    ["The large account", "It has more followers, but what counts is the price of 1,000 views, and here it is higher."],
    ["The small account", "A larger part of its followers watch, but what counts is the price of 1,000 views, and here it is higher."],
  ],
  "fin.currency-receive": [
    ["More euros", "One euro will buy more pounds. So the same pounds buy fewer euros."],
    ["Fewer euros", "One euro will buy fewer pounds. So the same pounds buy more euros."],
  ],
  "fin.currency-growth": [
    ["Spent more", "In pounds, which is what they pay, the sales went down. The rate only changes the euros."],
    ["Spent less", "In pounds, which is what they pay, the sales went up. The rate only changes the euros."],
  ],
  "acq.copy-promise": [
    ["Text A", "Text A leaves fewer orders once the cancelled ones are taken away. Its clicks do not pay the shop."],
    ["Text B", "Text B leaves fewer orders once the cancelled ones are taken away. Its clicks do not pay the shop."],
  ],
  "exec.position-message": [
    ["Sentence A", "Fewer people could say both after sentence A. A better part among those who understood does not bring back the others."],
    ["Sentence B", "Fewer people could say both after sentence B. A better part among those who understood does not bring back the others."],
  ],
  "exec.goal-progress": [
    ["Ahead", "A smaller part of the way is done than of the time. Count the way from the start, and not from zero."],
    ["Late", "A larger part of the way is done than of the time that has passed."],
  ],
  "cust.referral-cost": [
    ["The invitations", "With the two rewards, one friend costs more than a customer from the adverts. Add both, then compare."],
    ["The adverts", "Even with the two rewards, one friend costs less than a customer from the adverts."],
  ],
  "cust.referral-extra": [
    ["The invitations", "The rewards were also paid for the friends who would have come alone. With this real cost, the adverts are cheaper."],
    ["The adverts", "Even when only the friends brought by the programme are counted, one of them costs less than with the adverts."],
  ],
  "cust.referral-waves": [
    ["Smaller and", "Each customer brings more than one other here, so the next wave is larger."],
    ["Larger and", "Each customer brings less than one other here, so the next wave is smaller."],
  ],
  "acq.lead-source": [
    ["The trade fair", "Its contacts are often serious, but here one contract costs more. Compare the last step."],
    ["The adverts", "They bring more contacts, but few of them sign: here one contract costs more."],
  ],
  "acq.lead-goal": [
    ["Most contracts can be", "Half of the contracts take more weeks than the quarter has left."],
    ["Most contracts will be", "The quarter has more weeks left than half of the contracts need."],
  ],
  "acq.creator-deal": [
    ["The fee", "With so few orders, a part of each sale costs less than the fee. Compare the two amounts."],
    ["A part of", "With so many orders, a part of each sale costs more than the fee. Compare the two amounts."],
  ],
  "cust.cart-steps": [
    ["From the cart", "Compare the parts, and not the numbers of people: this step sees more people than the others."],
    ["From the form", "Divide the people who go on by the people who reached this step. Another step has a lower result."],
    ["From the delivery", "Divide the people who go on by the people who reached this step. Another step has a lower result."],
  ],
  "cust.cart-discount": [
    ["With the discount", "It brings more orders, and each of them leaves less. Compare the two amounts."],
    ["Without a discount", "Each order leaves more, but here the discount brings enough orders to pay for itself. Compare the two amounts."],
  ],
  "cust.email-compare": [
    ["New lamps", "It brought more in all, because its list is much longer. For 1,000 e-mails, it brings less."],
    ["Light for your desk", "It went to the right people, and still brings less for 1,000 e-mails. Look at the message itself."],
    ["Both the same", "Compare the two amounts for 1,000 e-mails: they are different."],
  ],
  "exec.market-range": [
    ["Shops that", "Its lowest and its highest are close to each other. Another line moves the total more: compare highest ÷ lowest."],
    ["Orders of", "Its lowest and its highest are close to each other. Another line moves the total more: compare highest ÷ lowest."],
    ["Amount of", "Its lowest and its highest are close to each other. Another line moves the total more: compare highest ÷ lowest."],
  ],
  "stat.interviews-people": [
    ["The first problem", "It was said many times, but by very few people. Count the people."],
    ["The second problem", "It was said many times, but by very few people. Count the people."],
    ["The text", "Fewer people spoke of it. Compare the three figures of the last column."],
  ],
  "stat.interviews-repair": [
    ["The choice of the colour", "Many visitors arrive there, but few are stopped. The form stops more people in a month."],
    ["The form", "It stops most of those who arrive there, but few visitors do. The choice of the colour stops more people in a month."],
  ],
  "exec.hiring-worth": [
    ["Hire: even", "Look at the sign of the careful guess: with it, the job costs more than it brings."],
    ["Try the work", "A trial is for a doubt. Here the two guesses have the same sign, so they give the same answer."],
    ["Do not hire", "At least one of the two guesses leaves money each month. Look at the signs again."],
  ],
  "acq.bid-lower": [
    ["The strict one", "Its ROAS is finer, but the other month leaves more euros after the adverts."],
    ["The lower one", "It brings more revenue, but the added money costs more than it leaves. Compare the two amounts left."],
  ],
  "acq.bid-brand": [
    ["Yes: the others", "Look at the others alone: their adverts cost more than their orders leave."],
    ["No: the name", "Look at the others alone: after their adverts, something is left."],
  ],
  "exec.launch-net": [
    ["adds money", "The large lamps not sold would have left more than the small ones bring."],
    ["takes more", "The small lamps leave more than what is lost on the large ones."],
  ],
  "exec.launch-pay": [
    ["Launch it", "After 12 months, the amount is still below zero. The shop asked for its money back within a year."],
    ["Not like this", "After 12 months, the amount is above zero: this is what the shop asked for."],
  ],
  "fin.price-pack": [
    ["leaves more", "More bulbs are sold, but those who already took one pay less too. The total goes down."],
    ["leaves less", "The new buyers of the bulb bring more than the discount given to the others."],
  ],
  "acq.social-seen": [
    ["The lamp being made", "It has more reactions because more people saw it. Compare the shares."],
    ["Three ways", "It has more reactions because more people saw it. Compare the shares."],
  ],
  "acq.social-cost": [
    ["Yes", "The hours cost more than these orders leave."],
    ["No", "These orders leave more than the hours cost."],
  ],
  "cust.inbox-spam": [
    ["Under 0.1%", "The rate is above 0.1%. Compare it with the two limits."],
    ["Between 0.1% and 0.3%", "The rate is not between the two limits. Look at the place of the decimal point."],
    ["Above 0.3%", "The rate is under 0.3%. Look at the place of the decimal point."],
  ],
  "cust.inbox-where": [
    ["Gmail", "People click there as much as in another service: they see the message."],
    ["Outlook", "People click there as much as in another service: they see the message."],
    ["Yahoo", "People click there as much as in another service: they see the message."],
  ],
  "cust.inbox-silent": [
    ["Stop writing", "The rate is far under the limit, and these people still bring orders. Nothing asks you to lose them."],
    ["Go on", "The rate of the whole list is above 0.3%. The messages of the good readers are in danger too."],
  ],
  "exec.incident-minutes": [
    ["Yes", "The breakdowns lasted longer than the minutes that the promise allows."],
    ["No", "The breakdowns together are shorter than the minutes that the promise allows."],
  ],
  "exec.incident-clock": [
    ["An alarm", "The team knew it quickly. The long wait is the repair."],
    ["A quick way back", "The repair was quick. The long wait is the time when nobody knew."],
  ],
  "bud.balance": [
    ["does not change", "Money leaves or enters, and nothing of the same value takes its place."],
    ["goes up", "The shop is not richer: what it owns and what it owes move together, or money leaves for good."],
    ["goes down", "Look at what the shop receives in exchange: wood, money, or the difference between the price and the cost."],
  ],
  "bud.burn-rate": [
    ["in time", "The runway is shorter than the time needed to find new money."],
    ["too late", "The runway is longer than the time needed to find new money."],
  ],
  "exec.flow-wait": [
    ["The wait for the decision", "It waits here too, but less than in front of another step."],
    ["The wait for the texts", "It waits here too, but less than in front of another step."],
    ["The wait for the check", "It waits here too, but less than in front of another step."],
    ["The wait for the day", "It waits here too, but less than in front of another step."],
  ],
  "exec.flow-date": [
    ["Yes", "At the pace of the slow weeks, the shop is not ready on that day. A printed leaflet cannot be corrected."],
    ["No", "Even at the pace of the slowest weeks, the shop is ready before the fair."],
  ],
  "acq.local-reach": [
    ["Within 5 km", "More of them come, but each click costs more: one visitor is dearer here."],
    ["Within 30 km", "The clicks are cheap, but few of these people come: one visitor is dearer here."],
  ],
  "acq.image-cost": [
    ["The photo", "Compare the price of one usable picture, with the rights and the hours. The AI picture costs less."],
    ["The AI picture", "The tool is cheap, but the hours are not. One of its usable pictures costs more than a photo."],
  ],
  "acq.image-rights": [
    ["Ask for the missing right", "Compare the two amounts: for these photos, a new session costs less."],
    ["Make new photos", "Compare the two amounts: asking for the missing right costs less."],
    ["Use them", "The shop paid for other uses, or for a time that has ended. The photographer can ask for money."],
  ],
  "acq.image-true": [
    ["The one that leaves", "A picture that shows a thicker rug misleads people, even when it leaves more money."],
    ["The AI picture, with", "The label says how the picture was made. The rug is still thinner than the one shown."],
  ],
  "cust.return-why": [
    ["the lamp", "The returns of the rug cost more. Compare the euros, and not the number sold."],
    ["the rug", "Its share is higher, but the returns of the lamp cost more: many more are sold."],
  ],
  "cust.return-free": [
    ["Free returns", "More orders arrive, but the returns take more than these orders bring."],
    ["Returns paid", "Each return costs less, but too many orders are lost."],
  ],
  "cust.help-reasons": [
    ["The parcel", "More people write about it, but each answer is short. Compare the hours."],
    ["The broken lamps", "Each one takes a long time, but there are few of them. Compare the hours."],
  ],
  "cust.help-bot": [
    ["costs less", "The invoice is lower. Add what the wrong answers lose: the total is higher than before."],
    ["costs more", "Even with the wrong answers, the total is lower than before."],
  ],
  "ana.tool-drop": [
    ["The tool sees", "The tool sees the same share of the orders as last month, and the till fell too."],
    ["The shop sells", "The till is almost the same as last month. Only the tool shows a fall."],
  ],
  "cust.trial-card": [
    ["E-mail only", "Count those who are still there after three months: the other way has more."],
    ["With the card", "It has more first payments. After three months, the other way has more customers."],
  ],
  "exec.hiring-score": [
    ["Person A", "Look at the totals with the weights: the other person has more points on what the job needs most."],
    ["Person B", "Look at the totals with the weights: the other person has more points on what the job needs most."],
  ],
  "exec.benchmark-share": [
    ["We won ground", "The market grew faster than our sales, so our part of it is smaller than last year."],
    ["We lost ground", "Our sales grew faster than the market, so our part of it is larger than last year."],
  ],
  "exec.benchmark-mix": [
    ["We sell better", "Give our visitors to the shops of the study: they would make more orders than we do."],
    ["The others sell better", "The totals say so, but the visitors are not the same. With ours, the shops of the study would make fewer orders."],
  ],
  "exec.benchmark-gap": [
    ["The conversion", "In euros, half of the gap in conversion is worth less than half of the gap in returns."],
    ["The returns", "In euros, half of the gap in returns is worth less than half of the gap in conversion."],
  ],
  "exec.agency-fee": [
    ["Agency A", "With the budget of today, the part that agency A takes is larger than the fixed price of agency B."],
    ["Agency B", "With the budget of today, the part that agency A takes is smaller than this fixed price."],
  ],
  "exec.agency-inside": [
    ["The agency", "For so many hours, the agency costs more than the month of the person."],
    ["The person", "The month of the person is paid in full, and there is not enough work here to be worth it."],
  ],
  "exec.agency-leave": [
    ["Agency A", "The amount at the start and the higher price of each month weigh more here than the right to leave."],
    ["Agency B", "Its month is cheaper, but the whole year is paid even if the shop stops. With these chances, that costs more."],
  ],
  "acq.resale-place": [
    ["On the marketplace", "Here the commission on one lamp is higher than the adverts for one sale on our own site."],
    ["On our own site", "Here the adverts for one sale cost more than the commission on one lamp."],
  ],
  "acq.resale-shop": [
    ["Each lamp leaves money", "The shop pays us less than the lamp costs."],
    ["Each lamp loses money", "The shop pays us more than the lamp costs. It is less than on our own site, but it is not a loss."],
  ],
  "acq.resale-moved": [
    ["Adds money", "What our own site lost is larger than what the marketplace leaves after its subscription."],
    ["Costs money", "Even with the sales that changed place, the marketplace leaves more than our own site lost."],
  ],
  "acq.reach-two": [
    ["The radio", "Count the adults that the radio adds: many of its listeners already see the posters. More posters add more people here."],
    ["More posters", "Compare the two numbers of new adults. Here, the radio adds more people who have seen nothing yet."],
  ],
  "acq.reach-known": [
    ["The campaign made", "Take away the rise of the south, then compare with the margin. The difference is smaller than the margin: chance alone can do this."],
    ["It may be only", "The difference between the two regions is larger than the margin. Chance alone would do that less than 5 times in 100."],
  ],
  "stat.alarm-cost": [
    ["Quiet", "This setting misses more frauds. Here, a missed fraud costs much more than the checks that you save."],
    ["Nervous", "This setting finds more frauds, but it makes you check many honest orders. Here, these checks cost more than the frauds."],
  ],
  "stat.alarm-place": [
    ["List A only", "Compare the share of right alarms of list A with 80%."],
    ["List B only", "Compare the share of right alarms of list B with 80%."],
    ["Neither", "In one of the lists, false reviews are so common that at least 80% of the alarms are right."],
  ],
  "stat.survey-silent": [
    ["Right: enough", "The number of answers makes the margin smaller. It does not change who answers: here, the regular customers answer much more."],
    ["Too bad", "It happens in some surveys. Here, look at the table: the group with the better score is the one that answers more."],
  ],
  "stat.survey-change": [
    ["Customers changed", "The change is smaller than its margin. An explanation now would be a story, and not a fact."],
    ["It may be only", "The change is larger than its margin. Chance alone would do that less than 5 times in 100."],
    ["Nothing changed", "No survey can prove that nothing changed. A small change can always hide inside the margin."],
  ],
  "bud.two-shops": [
    ["Shop A", "The depreciation of the van of shop B is smaller than the rent that shop A pays. Take away each cost once."],
    ["Shop B", "Its EBITDA is higher, but it leaves out the van. Take away the depreciation of one year."],
  ],
  "bud.working-capital": [
    ["Yes", "The new sales need more cash than there is in the bank, even before the campaign is paid."],
    ["No,", "There is more in the bank than the growth needs. The campaign must still be paid, but the question is about the working capital."],
  ],
  "bud.invest-later": [
    ["Pay in 12", "Here, the bank asks for less than the supplier: compare what is given back in a year with the full price."],
    ["Borrow, and", "Here, the bank asks for more than the supplier: compare what is given back in a year with the full price."],
  ],
  "bud.stock-order": [
    ["The big order", "Its price for one lamp is lower, but the lamps left in autumn lose more than that. Compare the two totals."],
    ["The small batches", "Nothing is left in autumn, but each lamp costs more. Here, the price off is worth more than the lamps left."],
    ["Both the same", "Compare the two totals: they are different."],
  ],
  "fin.promo-result": [
    ["It earned money, even", "Add the two changes. Together they are below 0: the shop would have more money without the promotion."],
    ["It earned money, then", "Look at the sign of each change, the promotion week first, then the two weeks together."],
    ["It lost money", "In the promotion week, the change is above 0: that week brought more than a normal one."],
  ],
  "mission.monday.read": [
    ["Search is growing", "Its growth is one hotel. Without this order, search brought €90, against €350 the week before."],
    ["The other customers", "There were 5 other orders, against 6 the week before. One order less is not an alarm."],
    ["The report is wrong", "The hotel paid, so its order counts. The report must show it, and say what it does to the total."],
  ],
  "mission.market.sale": [
    ["The shop also sells", "This is true, and the message does not speak of it. Step 3 does. The question is about the 400 sales themselves."],
    ["The commission", "Every shop pays it here. The figure hides what each sale leaves."],
    ["The number of people", "It would tell how many people buy, and not what these sales bring."],
  ],
  "mission.market.trial": [
    ["Too few", "240 were sold, more than any other product. Each one adds to the loss."],
    ["The subscription", "It is paid once for all the products, and it is not counted in this line."],
    ["Their price", "One box sells for €20 and costs €14. Something else makes the loss."],
  ],
  "mission.market.moved": [
    ["To choose the next", "The trial is over, and these products were not in it. They have another use here."],
    ["To sell more", "Nothing was done to sell them. This is why they are useful: only the season moved them."],
    ["To check that", "A mistake could be anywhere. These products answer another question: what would have happened without the trial?"],
  ],
  "mission.market.plan": [
    ["The adverts on", "They are counted in what the lamps and the shelves bring."],
    ["The sales that only", "They are taken away already: €720 for the lamps, and €240 for the shelves."],
    ["The subscription", "€110 is taken away for two months."],
  ],
  "mission.record.sales": [
    ["It went down by 15%", "The price lost 15%. The costs did not move, so the part that is left lost much more: €24, then €12."],
    ["It stayed the same", "The costs stayed the same, and the price did not. The €12 of the discount come from what is left."],
  ],
  "mission.record.returns": [
    ["People liked", "Nobody knows yet: people have 30 days, and this week is only some days old."],
    ["The post has lost", "Nothing says so. These customers opened their parcels a few days ago."],
  ],
  "mission.record.adverts": [
    ["The till must", "The till knows every order that was paid. The money in the bank says the same."],
    ["The tools have invented", "These orders exist. One person can meet two adverts and an e-mail before one order."],
  ],
  "mission.record.december": [
    ["The same offer, with twice", "Each order leaves about €6. Twice the adverts would need even more orders to be paid."],
    ["A larger discount", "One order would leave almost nothing. The number of orders to reach would go up again."],
  ],
  "mission.winter.usual": [
    ["The receipts of December", "This is true, and it is not what the total hides. Even with a perfect guess, the hole of November would not be seen."],
    ["The rent is not", "The rent is in what the shop pays each month."],
  ],
  "mission.winter.hotel": [
    ["The hotel will", "Nothing shows it. Even a customer who pays on the right day pays after the supplier."],
    ["The price is", "Each lamp is sold for more than it costs to make."],
  ],
  "mission.winter.adverts": [
    ["The adverts lose", "Count again: each lamp leaves money, and there is some left after the adverts."],
    ["December is above", "The account must first go through November. Below zero, the bank refuses the payments."],
  ],
  "mission.winter.help": [
    ["Refuse the hotel", "It now pays half in advance. To refuse it would give up €5,400."],
    ["Do everything", "Without the two calls, the account shows −€14,800. This is not bad luck: it is already written in the table."],
  ],
  "mission.recall.signal": [
    ["Batch A has no", "40 lamps cannot prove this for 700. If one lamp in 13 were too hot, this test would still find none about one time in 25."],
    ["The test of", "Nothing says so: the same people made the same test on both batches."],
    ["Batch A is as", "With the 15% of batch B, 40 lamps would show about 6. This test found none."],
  ],
  "mission.recall.wait": [
    ["The supplier must", "Nothing shows it. The supplier may be right, and the decision is the same."],
    ["A laboratory always", "It may find nothing. Then we start to sell again."],
    ["The other lamps", "Perhaps, and this is not a reason. The question is what happens if the lamp is dangerous."],
  ],
  "mission.recall.reach": [
    ["Send the same", "The people in town gave no address: they will not receive it. On the site, the silent ones have had it already."],
    ["Stop there", "About 39 lamps too hot are still in houses. Many people have not seen the message."],
    ["Wait until", "In one week, the poster brought 10 answers for 110 lamps. People who live far away do not walk past the door."],
  ],
  "mission.recall.cost": [
    ["The title is", "Its length is good. What it hides is the problem: nobody unplugs a lamp because of it."],
    ["People will all", "The title does not change what they choose. It changes how many people understand that they are in danger."],
    ["The supplier will", "This may be true with any title. It is not the reason why this one is wrong."],
  ],
  "mission.quiet.who": [
    ["Someone who did not", "The shop does not know it. Many people are happy with a lamp and do not need a second one yet."],
    ["Someone lost", "Some of them will come back alone: 18 in this group, if the habit holds."],
    ["Someone who waits", "Nothing in the figures speaks about the price. It is a guess, and an expensive one if it leads to a voucher."],
  ],
  "mission.quiet.test": [
    ["So that the letter goes", "Chance does the opposite: it gives both groups the same mix of good and less good customers."],
    ["To send fewer", "It does send fewer letters, but any group would do that. Chance makes the comparison fair."],
    ["To be sure that", "A test can also show that the letter does nothing. Chance makes it honest, not successful."],
  ],
  "mission.quiet.money": [
    ["The 400 letters", "They cost €320. This is a lot, and the vouchers of the 28 others cost €336."],
    ["The 20 extra", "Each one still leaves €12 after the voucher. Together they bring €240."],
    ["The second group", "It costs nothing, and it brings €672."],
  ],
  "mission.quiet.better": [
    ["The price of the e-mails", "It is counted: 400 × €0.02 = €8 for each e-mail."],
    ["The people who came", "They are counted: €672 is what the group with nothing brought."],
    ["The customers who", "They belong to step 1. They are not in these groups."],
  ],
  "mission.exp.tests": [
    ["E2 only", "E2 has the smallest z of the three: with so few users, this difference can come from chance."],
    ["All three", "Compare each z with 1.96. The one of E2 is below."],
    ["None", "Compare each z with 1.96. Two of them are above."],
  ],
  "mission.exp.quality": [["Yes", "With a random 50/50 split, a gap of 1,200 people almost never happens. Something sorted the recipients, so the two groups are not comparable, whatever the open rates."]],
  "mission.quarter.cash": [
    ["Ad spend", "Ads are a cost, and they are paid this month: they lower cash and profit by the same amount."],
    ["Revenue", "The customers of this shop pay when they order: revenue enters cash the same month."],
    ["Fixed costs", "They are paid this month: they lower cash and profit by the same amount."],
  ],
  "mission.quarter.luck": [
    ["The decision was good", "Good results can follow a weak decision when the month is lucky. Compare with what was expected."],
    ["The decision was bad", "The reference knew things that you could not know. It shows what was possible, not what you should have seen."],
    ["Nothing", "One month does not prove much, but it separates what was expected from what came by luck."],
  ],
  // Each measure answers another question: say which one.
  "exec.which": [
    ["Contribution per order", "This says how many euros an order leaves, once the costs that come with it are paid. It answers “what do we keep on an order?”."],
    ["Average order value", "This is the sales divided by the orders. It answers “how much does a customer spend at once?”, before any cost."],
    ["Gross margin rate", "This is a share of the sales, left once the goods are paid. It answers “out of €100 of sales, what is left?”."],
    ["Blended CAC", "This is all the marketing divided by all the new customers. It answers “what did one new customer cost us?”."],
    ["Markup", "This compares the profit with the cost of the goods. It answers “how much do we add to what we paid?”."],
    ["Conversion rate", "This is the orders divided by the visits. It answers “out of 100 visits, how many buy?”."],
    ["Break-even orders", "This is a number of orders. It answers “how many must we sell to pay the fixed costs?”."],
    ["Orders per visit", "This is the conversion rate without the percent. It speaks about visits, not about costs."],
    ["Retention rate", "This follows a group of customers. It answers “how many of them came back?”."],
    ["Months of cash left", "This is the cash divided by what goes away each month. It answers “how long can we go on?”."],
    ["CAC payback", "This is a number of months for one customer. It answers “when has this customer paid back what they cost?”."],
    ["Sales growth", "This compares the sales of two periods. It answers “are we selling more than before?”."],
    ["Paid-media CAC", "This is the ads alone, divided by the customers they brought. It answers “what do the ads pay for one customer?”."],
    ["Cost per order", "This divides by all the orders, also those of people who had already bought. The question is about something else."],
    ["ROAS", "This uses the sales that the ad platform claims. It answers “what do the ads bring, by their own count?”."],
    ["MER", "This is all the sales divided by all the marketing. It answers “what does the whole shop sell for one euro of marketing?”."],
  ],
};

export function whyNot(id, option) {
  return WHY_NOT[id]?.find(([start]) => String(option).startsWith(start))?.[1] ?? null;
}
