// Reading questions, version 2. In version 1 the right answer was almost always
// the longest one, and the second one of the list: it could be found without
// reading. Same questions, same explanations, same skills. Options are written
// with the right answer first; placeOf() then gives each question its own order,
// always the same one, spread over the four places.
//
import { hash } from "../../ids.mjs";

// exercise id -> question id -> [right answer, three wrong answers]
export const QUESTIONS_V2 = {
  "py2.ai-explain": {
    q_cause: ["The default list is created once and reused by every call", "append returns a new list, which the function forgets to return", "Emails are compared without being put in lower case first", "march and april are two names given to the same variable"],
    q_fix: ["Use subscribers=None, and create a new list inside when it is None", "Call subscribers.clear() on the first line of the function", "Use an empty tuple () as the default, then append to it", "Return a copy with subscribers[:] at the end of the function"],
  },
  "py2.traceback-chain": {
    q_what: ["conv is None, and a number cannot be divided by None", "conv is 0, which is a division by zero", "spend is missing from one of the rows", "rows is empty, so there is nothing to divide"],
    q_cause: ["conversions() returns nothing when clicks is 0", "print() returns None after showing the value", "sum() returns None when it is given a generator", "The CSV reader turns empty cells into None"],
  },
  "py2.ai-sort": {
    q_side: ["It is now sorted by ROAS", "Nothing: top3 works on its own copy", "It has lost the campaigns below the top 3", "It has been converted to a tuple"],
    q_fix: ["return sorted(campaigns, key=…, reverse=True)[:3]", "campaigns = campaigns on the first line, then the same sort", "campaigns.sort(key=…, reverse=False) and return the last 3", "return campaigns[-3:] without sorting at all"],
  },
  "py3.pd-read-results": {
    q_mean_ratios: ["Small campaigns weigh as much as large ones", "None: the two calculations always give the same number", "The mean of the ratios is always above the ratio of the totals", "pandas cannot compute the mean of a column by group"],
    q_display: ["It returned less tracked revenue than it cost: check its role before cutting it", "It should be stopped now, since a channel below its cost can never be useful", "It loses money on each of its campaigns, whatever their size and their audience", "It would become profitable if its budget were doubled next quarter"],
    q_excluded: ["So that readers know which spend is missing from the KPIs", "Because pandas requires it before a table can be exported", "Because excluded rows are always mistakes made by the analyst", "So that the total of the table looks closer to the invoice"],
    q_axis: ["Bar lengths no longer compare the values", "Nothing: it only zooms on the differences", "The values written on the bars become wrong", "Matplotlib refuses to draw bars with this setting"],
  },
  "py4.read-stats": {
    q_var: ["Population variance, ÷ N", "Sample variance, ÷ (n − 1)", "The squared standard error", "The variance of a sample of 30 orders"],
    q_se: ["The standard error roughly halves, the SD stays about the same", "The SD roughly halves, the standard error stays about the same", "Both roughly halve, since they are computed from the same data", "Neither changes: they describe the customers, not the sample"],
    q_e1: ["The lift is unlikely to be zero, but it does not pay for the licence", "The engine should be deployed, since a significant lift always pays", "The lift is large, because the p-value is far below 0.05", "There is a 99.95% chance that the new engine works"],
    q_banner: ["Nothing yet: the groups are not comparable, find out why first", "Ship B: the difference is significant at the 5% level", "Reweight the groups to 50/50, then keep the same p-value", "Remove users from B at random until the split is even"],
    q_channels: ["Email customers place larger baskets, but the channel may not be the cause", "Moving budget to Email will make the average basket of the shop larger", "Social makes its customers spend less than they would have through Email", "Email is the better channel, since the test compares equal customers"],
    q_weeks: ["Weeks of one campaign are correlated, so the test is too optimistic", "None: each week is a separate and independent observation", "The test is too cautious, so it will miss most real differences", "A t-test needs at least 100 points in each of the two groups"],
    q_paired: ["A paired method, such as McNemar's test", "A two-proportion z-test on the accuracies", "A chi-square test of the 50/50 split", "Welch's t-test on the two accuracies"],
    q_boot: ["For a handful of points, or for the maximum", "For the median of a sample of 300 orders", "For any statistic that also has a formula", "Never: resampling makes no assumptions"],
  },
  "py5.read-time": {
    q_mtd: ["Half a month is compared with a full one", "Nothing: revenue really has fallen since October", "October has 31 days and November only 30", "The figures should be shown by week, not by month"],
    q_outage: ["Three days are missing: compare daily averages, and say so", "Demand collapsed that week, so the forecast must be lowered", "Fill the three missing days with zeros, so that the week is complete", "Delete the week from the history, without a note"],
    q_bf: ["The same week last year", "The average of all the weeks of the year", "The week before, with a rolling average", "Nothing else: +60% speaks for itself"],
    q_leak: ["It uses November values that were unknown on 31 October", "It proves that the new model is better than the naive one", "MAE is the wrong metric for data that has a season", "A seasonal naive forecast is too weak to be a baseline"],
    q_tz: ["29 March, at 00:30 in Paris", "28 March, at 23:30 as in UTC", "28 March, at 22:30 in Paris", "It depends on the server's clock"],
    q_cron: ["The laptop may be off, and errors may go unseen", "Nothing: once it is installed, cron always runs", "Cron needs a paid service to run every day", "Cron only works while the browser is open"],
    q_ttest: ["Consecutive weeks are correlated", "None: two groups of weeks are enough", "The data must be daily for a t-test", "A t-test cannot compare sums of money"],
  },
  "py5.review-dashboard": {
    q_axis: ["Misleading: the change is +21%, not ×2", "Fine: it zooms on the change that matters", "Fine, if the title of the chart says “zoomed”", "Misleading: two weeks need a pie chart"],
    q_excluded: ["Apply the same rule to both weeks, and state it", "Fine: refunds are not revenue, so they can be left out", "Remove the same number of orders from the other week", "Report both numbers, without any comment on the rule"],
    q_ctr: ["A small test weighs as much as a huge campaign", "Nothing: a mean of percentages is a percentage", "CTR can never be averaged, even with weights", "The median CTR should always be used instead"],
    q_sig: ["Check whether +0.1 point pays: the evidence is weak", "Ship it: a p-value below 0.05 settles the question", "There is a 96% chance that the new version is better", "The result is not significant, so there is no effect"],
    q_se: ["No: the SE is about the mean, not about single baskets", "Yes: a small SE means that baskets barely vary", "Yes: the SE and the SD are two names for one figure", "No: stability can only be shown with a t-test"],
    q_week: ["Compare complete weeks, or the same four days", "It is a real drop, and the team should be told today", "Multiply the four days by 7/4 and keep the same claim", "Leave Thursday out, since the day is not finished"],
    q_day: ["That day had 25 hours in Paris", "Nothing: a record is a record", "That day had only 23 hours in Paris", "Days should be grouped in UTC instead"],
    q_auto: ["The laptop was probably off or asleep: check the log", "The script is broken, since it ran well by hand", "Cron does not exist on laptops, only on servers", "The Monday file was empty, so nothing was written"],
  },
  "py6.read-api": {
    q_status: ["Wait about 5 seconds, then retry within the allowed attempts", "Treat it as a permanent client error and stop at once", "Retry at once in a loop, until the server finally answers", "Delete the API key and create a new one before retrying"],
    q_pagination: ["Raise an explicit error: the cursor is repeating", "Append the items again, and stop when memory is full", "Stop there, and return the list as if it were complete", "Ask for larger pages, so that the cursor is not needed"],
    q_secret: ["Remove the token from the code and the logs, and replace it", "Keep it: logs are private and only the team can read them", "Move the token from the header to the query string", "Keep the token, but send the log to the API provider only"],
    q_parse: ["Read the tags as data with html.parser, and run nothing", "Run the page's scripts in a browser, then read the result", "Call eval() on the HTML to turn it into a dictionary", "Use one regular expression on everything, scripts included"],
    q_seo_status: ["An HTTP 500 issue, taken from the crawl export", "A healthy page, since its saved HTML has no issue", "A missing title, because error pages have no title", "A redirect to the homepage, as for most errors"],
    q_seo_limit: ["No: only the supplied pages were checked, not the whole site", "Yes: Python parsed every page, so the audit is complete", "Yes: eight pages are enough to represent any website", "Yes: a site without issues will rank for its keywords"],
  },
  "py6.read-data": {
    q_saved: ["No: only today's HTTP observation can say so", "Yes: if its tags can be parsed, the page is up", "Yes, as long as the saved page has a title", "Only if the page contains no script tag"],
    q_join: ["COUNT(*) counts the unmatched row as 1; COUNT(s.day) gives 0", "Nothing: the two counts are always equal after a LEFT JOIN", "COUNT(*) should be replaced by SUM(*) to count the days", "LEFT JOIN should be changed to RIGHT JOIN to get 0"],
    q_null: ["Aggregates skip NULL: the average uses known rows only", "NULL is treated as 0 in the total and in the average", "AVG counts NULL as zero, but SUM leaves it out", "COUNT(conversions) also counts the rows with NULL"],
    q_injection: ["Use a ? placeholder and pass the value separately", "Escape each quote with a backslash before the query", "Remove the WHERE clause and filter the rows in Python", "Accept only lowercase letters in the parameter"],
    q_idempotent: ["Rows are updated by a stable id, not added again", "Each run appends the same 12 rows to the table", "The script deletes the whole database before each run", "Duplicates are stored, but hidden in the CSV export"],
    q_export: ["Keep it empty: 0.00 would mean a known zero discount", "Change it to 0.00, since numbers are easier to add up", "Drop the column, since some of its values are missing", "Replace it by the average discount of the other rows"],
    q_quality: ["Log each rejected row with its reason, and count them", "Drop the bad rows and keep going, without a message", "Stop the whole run as soon as one duplicate is found", "Keep the last duplicate, and turn missing values into 0"],
  },
  "py7.read-model": {
    q_broadcast: ["Subtracts each column's mean from that column", "Raises a ValueError, because the shapes differ", "Subtracts the mean from the first four rows only", "Gives an array of shape (100, 4, 4)"],
    q_sigmoid: ["np.exp(1000) overflows to infinity", "Nothing: the formula is safe for any z", "The result becomes a negative probability", "The function refuses negative numbers"],
    q_coef: ["More tickets go with higher odds of churn, other features fixed", "Each extra ticket raises the probability of churn by 42 points", "Support tickets are what makes these customers leave", "Every customer who has opened a ticket will end up leaving"],
    q_threshold: ["Keep the threshold chosen on validation, and report test once", "Try other thresholds on test until the score gets higher", "Set the threshold to 0.5, whatever each error costs", "Drop the test set and report the training accuracy"],
    q_imbalance: ["It finds no churner: always answering “no” also gives 92%", "It is excellent: 92% of the customers are classified correctly", "Its F1 score must be high too, since the accuracy is high", "The test set is wrong, and its churners should be removed"],
    q_overfit: ["It has probably overfitted: the gap is the warning", "It is ready: test F1 will also be close to 0.99", "Training F1 should be reported, since it is higher", "The validation set is too hard and should be replaced"],
  },
  "py7.ai-audit": {
    q_scale_line: ["The mean and std are computed on X_all, test rows included", "predict_proba is called on X_test at the end of the script", "The list of thresholds is sorted before the loop starts", "best_acc is printed before the loop has finished"],
    q_axis_shape: ["Shape (6,): one std per feature column", "Shape (1000,): one std per customer row", "Shape (1,): one std for the whole array", "Shape (1000, 6): one std per cell"],
    q_threshold_bug: ["It is chosen with the test labels, so the score is too good", "No problem: test data is the right place to tune it", "The list is too short: it should go from 0.01 to 0.99", "A threshold should always be exactly 0.5 for two classes"],
    q_accuracy_bug: ["Always answering “no churn” already gives about 92%", "Nothing: an accuracy above 80% is always strong", "Accuracy should be computed on the churners only", "The threshold loop has already removed the imbalance"],
    q_hardcoded: ["Only that a number was computed: nothing shows it is ready", "The model is ready, because the script printed its accuracy", "The model is causal, because it uses logistic regression", "The test set is not needed once the training has finished"],
    q_causal: ["Wrong: a coefficient shows an association, not a cause", "Correct, because the model is a logistic regression", "Correct, as long as the accuracy is above 80%", "Correct, once gradient descent has run long enough"],
    q_fix: ["Fit the scaler on train, choose the threshold on validation, use test once", "Fit the scaler on all rows, choose the threshold on test, then use validation", "Train on test, choose the threshold on validation, report the training accuracy", "Drop validation, then tune the model and the threshold on the test set"],
  },
};

const placeOf = (exerciseId, questionId, count) => parseInt(hash(`${exerciseId}/${questionId}`).slice(0, 6), 16) % count;

// The exercise as it is now served: version 2 when its options changed.
export function withQuestionsV2(exercise) {
  const changed = QUESTIONS_V2[exercise.id];
  if (!changed) return exercise;
  const questions = exercise.questions.map((q) => {
    const [right, ...options] = changed[q.id] ?? [q.options[q.answer], ...q.options.filter((_, i) => i !== q.answer)];
    const answer = placeOf(exercise.id, q.id, options.length + 1);
    options.splice(answer, 0, right);
    return { ...q, options, answer };
  });
  return { ...exercise, version: 2, questions };
}
