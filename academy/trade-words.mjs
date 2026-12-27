// The words of marketing, finance and data that the lessons use, in one place.
// Each one: the word, what the letters stand for, its French name (the one heard
// at work in France), a definition that stands alone, and the lesson that teaches
// it. Reading them is never recorded. trade-words.test.mjs checks that every
// lesson exists and speaks of the word, and that no abbreviation is left out.
const g = (title, rows) => ({ title, words: rows.map(([word, long, fr, text, lesson]) => ({ word, long, fr, text, lesson })) });

export const TRADE_WORDS = [
  g("Results and margins", [
    ["KPI", "Key performance indicator", "indicateur clé de performance", "One of the few figures that a team follows to know if it reaches its goal.", "exec.dashboard"],
    ["VAT", "Value added tax", "TVA", "A tax that the shop collects for the state. The customer pays it, and it is not revenue.", "fin.revenue"],
    ["Net revenue", "", "chiffre d’affaires net", "What the shop sold, without VAT, after discounts and refunds.", "fin.revenue"],
    ["COGS", "Cost of goods sold", "coût des marchandises vendues", "What the products that were sold cost: buying or making them, and bringing them in.", "fin.cogs"],
    ["Gross profit", "", "marge brute, en euros", "Net revenue − cost of goods sold.", "fin.gross-profit"],
    ["Gross margin", "", "taux de marge brute ; dans le commerce, taux de marque", "Gross profit ÷ net revenue. A share of the selling price: 60% means that €60 of every €100 remain.", "fin.gross-margin"],
    ["Markup", "", "dans le commerce, taux de marge", "What is added to the cost, as a share of the cost. Bought €50 and sold €100: the markup is 100%, and the margin 50%. In a French shop, “taux de marge” is often this one: ask before you compare.", "fin.markup"],
    ["Fixed cost", "", "coût fixe", "A cost that does not change with the number of sales, such as the rent.", "fin.cost-behaviour"],
    ["Variable cost", "", "coût variable", "A cost that each sale brings, such as the parcel or the payment fee.", "fin.cost-behaviour"],
    ["Contribution margin", "", "marge sur coûts variables", "Revenue − all the variable costs. It is what each sale leaves to pay the fixed costs, then the profit.", "fin.contribution"],
    ["Break-even", "", "seuil de rentabilité", "The number of sales that pays all the costs: no profit and no loss.", "fin.break-even"],
    ["P&L", "Profit and loss statement", "compte de résultat", "The table that goes from revenue to profit, one cost after the other.", "bud.pnl"],
    ["EBITDA", "Earnings before interest, taxes, depreciation and amortisation", "proche de l’EBE, l’excédent brut d’exploitation", "The profit of the activity itself, before loans, taxes and the wear of the equipment. It is not cash.", "bud.finance-words"],
    ["Depreciation", "", "amortissement", "The price of a machine or a van, spread over the years when it is used.", "bud.finance-words"],
    ["Working capital", "", "besoin en fonds de roulement (BFR)", "The money held in stock and in unpaid invoices, less what you still owe to suppliers.", "bud.finance-words"],
    ["Cash flow", "", "flux de trésorerie", "The money that really comes in and goes out, at the date when it moves.", "bud.cash"],
    ["Variance", "In a budget", "écart", "The difference between what was planned and what happened.", "bud.variance"],
  ]),
  g("Winning customers", [
    ["Impression", "", "impression", "One display of an advert. Nobody may have looked at it.", "acq.funnel"],
    ["CTR", "Click-through rate", "taux de clic", "Clicks ÷ impressions.", "acq.funnel"],
    ["Conversion rate", "", "taux de conversion", "The share of visits or clicks that end with the action you want, such as an order. Always say what is counted below the line.", "acq.funnel"],
    ["CPM", "Cost per mille", "coût pour mille", "The price of 1,000 impressions.", "acq.costs"],
    ["CPC", "Cost per click", "coût par clic", "Spend ÷ clicks.", "acq.costs"],
    ["CPA", "Cost per acquisition, or per action", "coût par acquisition", "Spend ÷ conversions. Ask which action is counted: a sale, a sign-up or a call.", "acq.costs"],
    ["CAC", "Customer acquisition cost", "coût d’acquisition client", "What it costs to win one new customer. Paid CAC divides by the customers that adverts brought, and blended CAC by all the new ones.", "acq.cac"],
    ["ROAS", "Return on ad spend", "retour sur dépenses publicitaires", "Revenue that the adverts claim ÷ what they cost. 4× means €4 of sales for €1: it is not a profit.", "acq.roas-mer"],
    ["MER", "Marketing efficiency ratio", "ratio d’efficacité marketing", "All the revenue ÷ all the marketing spend. It does not depend on who claims the sale.", "acq.roas-mer"],
    ["B2B", "Business to business", "vente aux entreprises", "Selling to companies. Selling to people is B2C.", "acq.leads"],
    ["Lead", "", "contact commercial, prospect", "A person or a company that left an address or asked a question, and did not buy yet.", "acq.leads"],
    ["Reach", "", "couverture", "The number of different people who saw an advert at least once.", "acq.reach"],
    ["Frequency", "", "répétition", "How many times each person reached saw the advert, on average.", "acq.reach"],
    ["Brand awareness", "", "notoriété", "The share of people who know that you exist. A survey measures it, before and after.", "acq.reach"],
    ["Marketplace", "", "place de marché", "A large site where many shops sell their products, and pay a commission on each sale.", "acq.resale"],
    ["Reseller", "", "revendeur", "A shop that buys your products and sells them again, at its own price.", "acq.resale"],
    ["Wholesale price", "", "prix de gros", "The price that a reseller pays to you, without VAT and before it adds its part.", "acq.resale"],
    ["Copywriting", "Copywriting", "rédaction publicitaire", "Writing to make somebody act: an advert, a product page, the word on a button.", "acq.copy"],
    ["AIDA", "Attention, interest, desire, action", "attention, intérêt, désir, action", "Four steps of a text that sells, from the title to the button.", "acq.copy"],
    ["CTA", "Call to action", "appel à l’action", "The words that say what to do next, for example on a button.", "acq.copy"],
    ["Heatmap", "Heatmap", "carte de chaleur", "A picture of a page that shows where people click, or how far down they read.", "acq.copy"],
    ["MQL", "Marketing qualified lead", "contact qualifié par le marketing", "A contact that marketing finds ready for a call. When the sales team accepts it, it becomes an SQL, a sales qualified lead.", "acq.leads"],
    ["Pipeline", "", "devis en cours, portefeuille d’affaires", "The quotes that wait for an answer. Each one counts with its chance, and not with its full amount.", "acq.leads"],
    ["Win rate", "", "taux de signature", "Contracts signed ÷ quotes sent, for the quotes that are decided.", "acq.leads"],
    ["ROI", "Return on investment", "retour sur investissement", "(What it brought − what it cost) ÷ what it cost. Count the profit, and not the revenue.", "bud.invest"],
    ["SEO", "Search engine optimisation", "référencement naturel", "The work that helps a page to be found in a search engine without paying for an advert.", "mission.seo"],
    ["Attribution", "", "attribution", "The rule that decides which advert or channel gets the credit for a sale. Another rule gives other figures for the same sales.", "ana.attribution"],
    ["Incrementality", "", "incrémentalité", "The sales that would not exist without the campaign. An advert can claim many sales and add few.", "acq.incrementality"],
    ["MMM", "Marketing mix modelling", "modélisation du mix marketing", "A model that estimates what each channel adds, from weeks of spend and sales. No individual person is followed.", "ana.mmm"],
  ]),
  g("Keeping customers", [
    ["AOV", "Average order value", "panier moyen", "Revenue ÷ number of orders.", "cust.basics"],
    ["LTV", "Lifetime value", "valeur vie client", "What a customer brings during the whole relation. Ask if it is revenue or margin: margin is the useful one.", "cust.ltv"],
    ["Payback", "", "délai de récupération", "The time that a customer needs to pay back what it cost to win them.", "cust.ltv-cac"],
    ["Retention", "", "rétention, fidélisation", "The share of customers who are still there after a given time.", "cust.retention"],
    ["Churn", "", "attrition", "The share of customers who leave during a period. Retention and churn add up to 100%.", "cust.retention"],
    ["Referral", "Referral programme", "parrainage", "A customer invites a friend with a link, and the shop gives a reward. Without a reward, it is word of mouth.", "cust.referrals"],
    ["K", "Viral coefficient", "coefficient de viralité", "Friends invited by one new customer × the share who order. Below 1, each wave is smaller than the last one.", "cust.referrals"],
    ["Constant currency", "Change at constant currency", "à taux de change constant", "The change of the sales without the effect of the exchange rate: what the customers did.", "fin.currency"],
    ["SWOT", "Strengths, weaknesses, opportunities, threats", "forces, faiblesses, opportunités, menaces", "Four boxes to sort facts: the first two are inside the shop, the two others come from outside.", "exec.position"],
    ["Positioning", "Positioning", "positionnement", "The place that a shop wants in people's minds: for whom, instead of what, and for which reason.", "exec.position"],
    ["Persona", "Persona", "portrait d'un client type", "A portrait of a typical customer, built from real conversations, used to write for somebody.", "exec.position"],
    ["OKR", "Objectives and key results", "objectifs et résultats clés", "One sentence that says what should change, and two or three results with a number that show it.", "exec.goals"],
    ["Brief", "", "cahier des charges, brief", "The page that tells an agency the problem, the expected result, the budget and the date.", "exec.agency"],
    ["Structured interview", "", "entretien structuré", "An interview where everyone gets the same questions, and points on the same scale.", "exec.hiring"],
    ["Cannibalisation", "", "cannibalisation", "A new product takes sales from another product of the same shop. Count the whole shop, and not the new line alone.", "exec.launch"],
    ["Freemium", "", "version gratuite, version payante", "A version that stays free and does less, next to one that people pay for.", "cust.trial"],
    ["Deliverability", "", "délivrabilité", "The share of messages that arrive in the inbox, and not in the spam folder.", "cust.inbox"],
    ["SPF", "Sender Policy Framework", "SPF", "The list of the servers that may send e-mails in the name of a domain.", "cust.inbox"],
    ["DKIM", "DomainKeys Identified Mail", "DKIM", "A signature on each e-mail, which shows that it comes from the domain and was not changed.", "cust.inbox"],
    ["DMARC", "", "DMARC", "What to do with an e-mail that fails SPF and DKIM, and where to send the report.", "cust.inbox"],
    ["Incident", "", "incident", "A time when the site, or a part of it, does not work.", "exec.incident"],
    ["Post-mortem", "", "retour d’expérience", "One page after a breakdown: the hours, the cost, the causes, and what changes.", "exec.incident"],
    ["Balance sheet", "", "bilan", "A photo of one day: what the company owns, and what it owes.", "bud.balance"],
    ["Equity", "Shareholders’ equity", "capitaux propres", "What a company owns − what it owes: the part of its owners.", "bud.balance"],
    ["Cash flow statement", "", "tableau des flux de trésorerie", "Why the bank account moved during the year, starting from the profit.", "bud.balance"],
    ["Burn rate", "Net burn rate", "consommation de trésorerie", "The money that a company loses each month.", "bud.balance"],
    ["Kanban board", "", "tableau kanban", "Three columns, to do, in progress, done, with a limit on the cards in progress.", "exec.flow"],
    ["Sprint", "", "sprint", "One or two weeks to choose a few tasks, finish them and show them.", "exec.flow"],
    ["User story", "", "récit utilisateur", "Who needs something, what for, and how we will know that it works.", "exec.flow"],
    ["Local SEO", "", "référencement local", "The work to be shown on the map to people who search nearby.", "acq.local"],
    ["Price elasticity", "", "élasticité-prix", "How strongly orders react when a price changes.", "fin.pricing"],
    ["Organic", "", "organique, sans publicité", "Shown without paying: a post on a network, or a result of a search engine.", "acq.social"],
    ["Engagement rate", "", "taux d’engagement", "People who reacted, saved or answered ÷ people who saw the post, or ÷ followers. Say which one.", "acq.social"],
    ["Licence", "License", "licence, cession de droits", "What you may do with a picture that somebody else made: the uses, the places and the time.", "acq.images"],
    ["Return rate", "", "taux de retour", "Orders sent back ÷ orders sent. Wait until the parcels had the time to come back.", "cust.returns"],
    ["Contact rate", "", "taux de contact", "Messages received for 100 orders. It says if people need help more or less often.", "cust.help"],
    ["Activation", "", "activation, premier usage utile", "The first time that a product is really useful to a person who has just started.", "cust.trial"],
    ["Smart bidding", "Automated bidding", "enchères automatiques", "The advertising tool sets the price of each click, to reach a target that you give.", "acq.bidding"],
    ["Quality score", "", "niveau de qualité", "A mark of the advertising tool: does the advert answer the search, and is the page useful?", "acq.bidding"],
    ["Benchmark", "", "point de comparaison", "A figure of others, put next to yours: the shops of your trade, a competitor, or your own past.", "exec.benchmark"],
    ["Market share", "", "part de marché", "Your sales, divided by the sales of all the shops of the market in the same year.", "exec.benchmark"],
    ["ICE", "Impact, confidence, ease", "impact, confiance, facilité", "Three marks for each idea, put together to choose an order.", "exec.goals"],
    ["RICE", "Reach, impact, confidence, effort", "portée, impact, confiance, effort", "Like ICE, with the number of people reached, and divided by the work.", "exec.goals"],
    ["Cohort", "", "cohorte", "The people who started in the same period, followed together.", "cust.cohorts"],
    ["RFM", "Recency, frequency, monetary value", "récence, fréquence, montant", "Three questions to sort customers: when did they last buy, how often, and for how much?", "ana.rfm"],
    ["CRM", "Customer relationship management", "gestion de la relation client (GRC)", "The tool, or the team, that keeps the customers’ history and writes to them.", "ana.rfm"],
    ["NPS", "Net promoter score", "taux de recommandation net", "From a question marked 0 to 10: the share of 9 and 10, minus the share of 0 to 6. It goes from −100 to +100.", "stat.survey"],
  ]),
  g("Reading figures", [
    ["False positive", "", "faux positif, fausse alerte", "An alarm for somebody who did nothing. When the thing is rare, most alarms can be like this.", "stat.alarm"],
    ["Base rate", "", "taux de base", "How common something is before any test. It decides how far you can trust an alarm.", "stat.alarm"],
    ["Median", "", "médiane", "The value in the middle of the sorted list. One huge order does not move it.", "stat.centre"],
    ["Percentage point", "", "point de pourcentage", "The difference between two percentages: from 4% to 5% is 1 point, and an increase of 25%.", "math.points"],
    ["Standard deviation", "", "écart-type", "How far the values usually are from their average, in the same unit.", "stat.spread"],
    ["IQR", "Interquartile range", "écart interquartile", "The width of the middle half of the sorted values.", "stat.quantiles"],
    ["Outlier", "", "valeur aberrante, ou extrême", "A value very far from the others. Find out where it comes from before you remove it.", "stat.outliers"],
    ["Correlation", "", "corrélation", "Two values that move together. It does not say that one causes the other.", "stat.correlation"],
    ["Standard error", "", "erreur type", "How much an estimate would change from one sample to another.", "stat.standard-error"],
    ["Confidence interval", "CI", "intervalle de confiance", "A range of values that agree with the data. With the 95% method, about 95 intervals out of 100 contain the true value.", "stat.confidence"],
    ["MAPE", "Mean absolute percentage error", "erreur absolue moyenne en pourcentage", "By how many percent a forecast is wrong, on average, up or down.", "ana.forecast"],
    ["MAE", "Mean absolute error", "erreur absolue moyenne", "By how much a forecast is wrong, on average, in the unit of the data.", "ana.forecast"],
  ]),
  g("Tests", [
    ["A/B test", "", "test A/B", "Two versions shown at the same time to groups chosen at random. Only the version differs, so it explains the gap, or chance does.", "exp.design"],
    ["Control group", "", "groupe témoin", "The people who receive nothing new. Without them, nobody knows what would have happened anyway.", "exp.design"],
    ["Holdout", "", "groupe exclu", "Customers kept out of a campaign on purpose, to measure what it really adds.", "exp.holdout"],
    ["p-value", "", "valeur p", "How often chance alone would give a gap at least as large, if the two versions were the same. It is not the chance that you are wrong.", "exp.significance"],
    ["Power", "", "puissance", "The chance that a test sees an effect that is really there. 80% is a common choice.", "exp.power"],
    ["MDE", "Minimum detectable effect", "effet minimal détectable", "The smallest effect that the test has a good chance to see. Smaller effects need more people.", "exp.hypotheses"],
    ["SRM", "Sample ratio mismatch", "déséquilibre des groupes", "Groups that do not have the planned sizes. Something is broken in the test: look for it before you read the result.", "exp.srm"],
  ]),
  g("Deciding", [
    ["Expected value", "EV", "espérance", "Each possible result × its probability, all added up. It compares choices when the result is uncertain.", "exec.risk"],
    ["Marginal", "", "marginal", "About the next euro or the next unit, and not about the average so far.", "bud.marginal"],
    ["Scenario", "", "scénario", "A complete set of assumptions, such as low, central and high, calculated to the end.", "bud.scenarios"],
    ["TAM", "Total addressable market", "marché total", "What all the people who could buy this kind of product spend on it in a year.", "exec.market"],
    ["SAM", "Serviceable addressable market", "marché accessible", "The part of the market that your shop can really serve, with its products, places and languages.", "exec.market"],
  ]),
];

const plain = (text) => text.normalize("NFD").replace(/[\u0300-\u036f]/g, "").replace(/’/g, "'").replace(/-/g, " ").toLowerCase();
// Every word of the request is there, accents and capitals aside. The names come first.
export function findTradeWords(query, groups = TRADE_WORDS) {
  const asked = plain(query).split(/\s+/).filter(Boolean);
  const has = (text) => asked.every((w) => plain(text).includes(w));
  const names = (w) => [w.word, w.long, w.fr].join(" ");
  return groups.map(({ title, words }) => ({ title, words: [...words.filter((w) => has(names(w))), ...words.filter((w) => !has(names(w)) && has(names(w) + " " + w.text))] })).filter((x) => x.words.length);
}

// Words that also have an everyday meaning, or another one in statistics: they are
// looked up, and never announced beside a lesson.
const EVERYDAY = new Set(["Variance", "Marginal", "Scenario", "Power", "Impression", "Attribution"]);
const readable = (x) => (typeof x === "string" ? x : Array.isArray(x) ? x.map(readable).join("\n") : x && typeof x === "object" ? Object.values(x).map(readable).join("\n") : "");
const NAMED = TRADE_WORDS.flatMap((x) => x.words)
  .filter((w) => !EVERYDAY.has(w.word))
  .map((w) => [w, new RegExp(`(?:^|[^\\w-])${w.word.replace(/[/&]/g, "\\$&")}s?(?![\\w-])`, /[a-z]/.test(w.word) ? "i" : "")]);
// The words that a lesson or a mission uses and that another lesson teaches, in
// the order of the page. The model answer and the questions are left out: a word
// of theirs would say too much.
export function wordsHere(item) {
  const text = readable(item.kind === "mission" ? [item.summary, item.brief, item.dossier, item.recommendation?.prompt] : [item.summary, item.explain, item.formula, item.example, item.mistakes, item.professional]);
  return NAMED.filter(([w]) => w.lesson !== item.id).map(([w, named]) => [w, text.search(named)]).filter(([, at]) => at >= 0).sort((a, b) => a[1] - b[1]).map(([w]) => w);
}
