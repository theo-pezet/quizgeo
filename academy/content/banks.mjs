// Concept question banks (no calculation), added to each lesson's quick
// checks. Several questions per skill, so remembering one answer is not
// enough. Options are written with the right answer first (`answer: 0`);
// the bank generator shuffles them for each learner and case.

const q = (id, skill, question, options, explanation) => ({ id, skill, question, options, answer: 0, explanation });
// Questions added after a bank was published carry `since`: older bank
// versions keep drawing from the questions they were published with.
const q2 = (...args) => ({ ...q(...args), since: 2 });

// Summit phase 3: every skill evaluated by questions has at least two
// distinct questions (tested), so a review can ask something new.
export const BANKS = {
  "math.ratios": [
    q2("cheaper-total", "math.fraction-ratio.interpret", "Supplier A sells 10 kg for €25, supplier B 4 kg for €12. Which is cheaper per kilo?", ["A, €2.50 per kg against €3", "B, because the total is lower", "They cost the same"], "€25 ÷ 10 = €2.50; €12 ÷ 4 = €3."),

    q("share-range", "math.fraction-ratio.recall", "A share (part ÷ whole) is always…", ["Between 0 and 1", "Greater than 1", "A number of euros"], "The part cannot be bigger than the whole it belongs to."),
    q("compare-unit", "math.fraction-ratio.interpret", "Campaign A spent more than campaign B. What can you conclude about cost per customer?", ["Nothing yet: divide each spend by its customers first", "A is more expensive per customer", "B is more expensive per customer"], "Totals do not compare efficiency; ratios do."),
  ],
  "math.percentages": [
    q("decimal", "math.percentage.recall", "Which decimal is the same as 8%?", ["0.08", "0.8", "8.0"], "8% = 8 ÷ 100 = 0.08."),
    q("base", "math.percentage.recall", "A 15% payment fee on a €40 order is computed on…", ["The order amount, €40", "The fee itself", "€100"], "The base of a percentage is the amount it applies to."),
  ],
  "math.change": [
    q("recover", "math.percent-change.recall", "Traffic falls by 20%. To get back to the start, it must rise by…", ["More than 20%", "Exactly 20%", "Less than 20%"], "The rise applies to a smaller base: +25% is needed after −20%."),
    q("sign", "math.percent-change.recall", "Orders went from 500 to 450. The percentage change is…", ["Negative", "Positive", "Zero"], "New minus old is negative: −10%."),
  ],
  "math.points": [
    q("margin-move", "math.percentage-points.interpret", "A margin rate goes from 50% to 45%. Which is true?", ["Down 5 points, a 10% relative fall", "Down 5%", "Down 10 points"], "45 − 50 = −5 points; −5 ÷ 50 = −10%."),
    q("which", "math.percentage-points.interpret", "To compare two conversion rates in a meeting without ambiguity, say…", ["The difference in percentage points", "Only “up x%”", "Only the new rate"], "Points describe how far a rate moved; percent can be read two ways."),
  ],
  "math.averages": [
    q("mix", "math.weighted-average.recall", "No group changed its average order value, yet the overall average fell. Why?", ["The mix shifted towards the group with smaller orders", "It is impossible", "A rounding error"], "A weighted average moves when the weights change."),
    q("when", "math.weighted-average.recall", "When must an average be weighted?", ["When the values stand for groups of different sizes", "Never", "Only for money"], "Each group should count as much as its size."),
  ],
  "math.data": [
    q("credited", "math.data-reading.interpret", "A channel table credits €30,000 to email. What does it prove?", ["That €30,000 was attributed to email, not that email caused it", "That email caused €30,000 of sales", "That email is the best channel"], "Credited revenue depends on the attribution rule."),
    q("first", "math.data-reading.interpret", "What should you read first on any chart?", ["Its title, unit and scale", "The tallest bar", "The colours"], "They tell you what the bars mean and how to compare them."),
  ],
  "fin.revenue": [
    q("returns", "finance.revenue.recall", "A customer returns a product and is refunded. Net revenue…", ["Goes down by the refunded amount", "Does not change", "Goes up"], "Refunded returns are removed from gross sales."),
    q("vat-share", "finance.revenue.recall", "Customers paid €120 including 20% VAT. Revenue is…", ["€100", "€96", "€120"], "€120 ÷ 1.2 = €100; removing 20% of €120 takes off too much."),
  ],
  "fin.cogs": [
    q("stock", "finance.cogs.recall", "The shop buys a lot of stock this month but sells little. COGS is based on…", ["What was sold", "What was bought", "What is in stock"], "COGS follows sales, not purchases."),
    q("reseller", "finance.cogs.recall", "For an online shop that buys and resells products, COGS mainly includes…", ["Purchase price, inbound freight and product packaging", "Rent and salaries", "Advertising"], "Manufacturers also include production labour and overheads; our cases are resellers."),
  ],
  "fin.gross-profit": [
    q("negative", "finance.gross-profit.recall", "Gross profit is negative when…", ["Products are sold below their cost", "Advertising is too high", "Revenue falls"], "Only price and product cost enter gross profit."),
    q("not-net", "finance.gross-profit.recall", "A shop has a large gross profit. Can it still lose money?", ["Yes, if marketing and fixed costs are larger", "No, never", "Only if VAT is high"], "Gross profit still has to pay every other cost."),
  ],
  "fin.gross-margin": [
    q("base", "finance.gross-margin-rate.recall", "The gross margin rate divides gross profit by…", ["Revenue", "COGS", "Units sold"], "Dividing by COGS gives the markup."),
    q("target", "finance.gross-margin-rate.recall", "To price for a 60% margin, you divide the cost by…", ["0.4", "1.6", "0.6"], "The cost is the remaining 40% of the price."),
  ],
  "fin.markup": [
    q("hundred", "finance.margin-vs-markup.interpret", "A 100% markup corresponds to a margin rate of…", ["50%", "100%", "200%"], "Price = 2 × cost, so half the price is margin."),
    q("base", "finance.margin-vs-markup.interpret", "Markup and margin describe the same euros. What differs?", ["The base: cost for markup, price for margin", "The currency", "Nothing"], "Same numerator, different denominator."),
  ],
  "fin.cost-behaviour": [
    q2("volume-cut", "finance.cost-behaviour.interpret", "Orders fall by half. What happens to the average cost per order?", ["It rises, because fixed costs are shared by fewer orders", "It halves", "It stays the same"], "The variable part per order is unchanged; the fixed part per order doubles."),

    q("rent", "finance.cost-behaviour.recall", "Monthly warehouse rent is…", ["A fixed cost", "A variable cost", "Part of COGS"], "It does not change with one more order."),
    q("shipping", "finance.cost-behaviour.recall", "Shipping paid by the shop for each order is…", ["A variable cost", "A fixed cost", "Revenue"], "It grows with every order shipped."),
    q("unit-cost", "finance.cost-behaviour.interpret", "When volume doubles, the average cost per unit usually…", ["Falls, because fixed costs are shared by more units", "Doubles", "Stays the same"], "Variable cost per unit stays; fixed cost per unit halves."),
  ],
  "fin.contribution": [
    q("fee", "finance.contribution-margin.recall", "A payment fee of 2% of the price is…", ["A variable cost included in contribution", "A fixed cost", "Already in COGS"], "It comes with each order."),
    q("vs-gross", "finance.contribution-margin.recall", "Contribution per order compared with gross profit per order is…", ["Lower or equal", "Always higher", "The same thing"], "Contribution subtracts more variable costs."),
  ],
  "fin.break-even": [
    q("negative", "finance.break-even.interpret", "Each order loses €2 after variable costs. How many orders break even?", ["None: more orders only deepen the loss", "A very large number", "Fixed costs ÷ 2"], "Break-even needs a positive contribution per order."),
    q("price-cut", "finance.break-even.interpret", "A 10% price cut keeps the same costs. Break-even orders…", ["Rise", "Fall", "Stay the same"], "Contribution per order falls, so more orders are needed."),
  ],
  "fin.sheet": [
    q2("typed-total", "analytics.spreadsheet.interpret", "A colleague typed 117500 in the total cell instead of =SUM(B2:B5). What happens next month?", ["The total stays 117500 even when the figures change", "The sheet updates it automatically", "The cell shows an error"], "A typed number never follows the data."),
  ],
  "acq.funnel": [
    q2("cvr-base", "acquisition.funnel.recall", "The conversion rate of ad clicks divides orders by…", ["Clicks", "Impressions", "Ad spend"], "It measures what happens after the click."),
  ],
  "acq.costs": [
    q2("cpm-up", "acquisition.cost-metrics.interpret", "CPM rises by 20%, CTR and conversion rate do not change. CPA…", ["Rises by 20%", "Falls by 20%", "Does not change"], "CPA = CPM ÷ (1,000 × CTR) ÷ conversion rate."),
  ],
  "acq.blended": [
    q2("returning", "acquisition.cac.recall", "Ads brought 200 purchases, 80 of them by first-time customers. CAC divides the spend by…", ["80", "200", "120"], "Only first-time customers are acquired."),
  ],
  "acq.roas-mer": [
    q2("roas-def", "acquisition.roas-mer.recall", "ROAS divides attributed revenue by…", ["Ad spend", "Total revenue", "Contribution"], "Return on ad spend: revenue credited to ads per euro of ads."),
  ],
  "acq.first-order": [
    q2("max-cac", "acquisition.first-order.recall", "The highest CAC that the first order alone can pay back is…", ["The contribution of that first order", "The full value of the order", "The gross profit of the month"], "Product, shipping and fees must be paid before anything is left for acquisition."),
  ],
  "acq.incrementality": [
    q2("random", "acquisition.incrementality.recall", "Why must the holdout group be chosen at random?", ["So that it differs from the exposed group only by the ads", "To make it smaller", "Because platforms require it"], "Without random assignment, other differences could explain the gap."),
  ],
  "fin.month": [
    q("order", "finance.unit-economics.interpret", "In what order do these figures build up?", ["Revenue → gross profit → contribution → result after fixed costs", "Result → contribution → revenue → gross profit", "Contribution → revenue → result → gross profit"], "Each step removes one more layer of costs."),
    q("cut", "finance.unit-economics.interpret", "Contribution is €20 on a €50 order. A €5 discount reduces contribution per order by…", ["25%", "10%", "5%"], "€5 out of €20 is a quarter of what each order brings, although it is only 10% of the price."),
    q("lever", "finance.unit-economics.interpret", "Free shipping is offered and orders stay the same. Which figure falls first?", ["Contribution", "Gross profit", "Revenue"], "Shipping is a variable cost below gross profit."),
  ],
};
