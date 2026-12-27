"""New subjects are found with the words that people use for them."""
import pytest


@pytest.mark.parametrize("typed, found", [
    ("raise the price", "Should the lamp cost more?"),
    ("inflation", "Should the lamp cost more?"),
    ("AI overviews", "Do AI assistants recommend us?"),
    ("visibility", "Do AI assistants recommend us?"),
    ("negative keywords", "Which words waste our money?"),
    ("core web vitals", "Eight seconds to see a lamp"),
    ("npv", "Is it worth buying?"),
    ("abandoned cart", "Carts that nobody pays for"),
    ("upsell", "The bigger basket"),
    ("influencer", "Pay a creator for a video?"),
    ("tiktok", "Pay a creator for a video?"),
    ("keyword research", "What do these people want?"),
    ("cannibalization", "Two pages, one search"),
    ("AI agent", "The assistant that looks by itself"),
    ("BFR", "The words of the finance team: EBITDA, depreciation, working capital"),
    ("usability test", "Talk to ten customers"),
    ("subquery", "How much is an average order?"),
    ("lire un fichier", "A file, line by line"),
    ("utf-8-sig", "The export of a French spreadsheet"),
    ("lead scoring", "Sell to companies: from a contact to a contract"),
    ("object oriented", "A product that knows its price"),
    ("webhook", "The message that arrives twice"),
    ("backend", "A question comes in"),
    ("tokenizer", "Why does it cost more in French?"),
    ("temperature", "The same question, another answer"),
    ("transformers", "What does “it” mean?"),
    ("refactoring", "Repair: three amounts for one order"),
    ("decorator", "The line that starts with @"),
    ("semantic search", "Same meaning, other words"),
    ("word of mouth", "Customers who bring customers"),
    ("hreflang", "The English page shown to French people"),
    ("301", "The shop has moved three times"),
    ("OKR", "Plan a quarter: goals, order, and what to leave out"),
    ("prioritisation", "Plan a quarter: goals, order, and what to leave out"),
    ("clustering", "Groups that nobody named"),
    ("few-shot", "Show it, do not only explain it"),
    ("DNS", "The site goes online"),
    ("docker", "A project that is not yours"),
    ("npm install", "A project that is not yours"),
    ("composant", "A page in React and TypeScript"),
    ("useState", "A page in React and TypeScript"),
    ("password", "Somebody copied the list of customers"),
    ("rate limiting", "Ten thousand tries in one night"),
    ("exchange rate", "Sell in another currency"),
    ("copywriting", "Write words that sell, and that are true"),
    ("storytelling", "Write words that sell, and that are true"),
    ("heatmap", "Write words that sell, and that are true"),
    ("Bayes", "The alarm that is usually wrong"),
    ("brand awareness", "Be known by people who do not buy today"),
    ("sell on amazon", "Sell through somebody else: a marketplace, a reseller"),
    ("recruitment", "Hire someone: the need, the cost, a fair choice"),
    ("industry average", "Compare yourself with the others: benchmarks and market share"),
    ("crisis communication", "The lamp that gets too hot"),
    ("slow query", "Repair: the report that reads everything"),
    ("rollback", "214 rows changed"),
    ("gdpr", "A customer asks to be forgotten"),
    ("creative brief", "Work with an agency: the brief, the price, the way out"),
    ("install Python", "The first evening on your own computer"),
    ("venv", "The first evening on your own computer"),
    ("backlinks", "They recommend a page that is gone"),
    ("SWOT", "What will people remember about you?"),
    ("positioning", "What will people remember about you?"),
    ("persona", "What will people remember about you?"),
    ("CSRF", "The page about cats that cancels orders"),
    ("log out", "Still signed in, on a phone that was lost"),
    ("server project", "A day at the server of the shop"),
    ("TAM", "How large is this market?"),
    ("customer satisfaction", "What customers say: surveys and the NPS"),
    ("robots.txt", "The lamps have disappeared from Google"),
    ("sitemap", "The list that you give to search engines"),
    ("inventory", "Stock: when to order, and how many"),
    ("emailing", "E-mail: read a newsletter in euros"),
])
def test_a_word_of_the_trade_leads_to_the_subject(page, typed, found):
    page.click("#globalSearchBtn")
    page.fill("#globalSearchInput", typed)
    page.locator("#globalSearchResults", has_text=found).wait_for(timeout=5000)


# Words of the trade (Finance and Python; those of the web are in test_atlas_library.py) for subjects that have a plainer title. One page for all of
# them: opening it once per word would take minutes.
TRADE = {
    "buyer persona": "What will people remember about you?",
    "marketing mix modeling": "Marketing mix modelling: the ideas",
    "multi-touch attribution": "Attribution modelling",
    "mrr": "Subscriptions: churn and lifetime",
    "deliverability": "E-mail: read a newsletter in euros",
    "competitor analysis": "Compare yourself with the others: benchmarks and market share",
    "stakeholders": "Executive reporting",
    "delegation": "Hire someone: the need, the cost, a fair choice",
    "procurement": "Work with an agency: the brief, the price, the way out",
    "prompt engineering": "Show it, do not only explain it",
    "zapier": "The message that arrives twice",
    "unit economics": "First-order profitability",
    "wacc": "Is it worth buying? Payback, and money that comes later",
    "international": "Sell in another currency",
    "data quality": "Clean the names in an export",
    "facebook ads": "Be known by people who do not buy today",
    "webinar": "Sell to companies: from a contact to a contract",
    "retail media": "Sell through somebody else: a marketplace, a reseller",
    "smart bidding": "Let the machine set the bids",
    "quality score": "Let the machine set the bids",
    "product launch": "Launch a new product",
    "go to market": "Launch a new product",
    "freemium": "Free first: a trial, or a free version",
    "essai gratuit": "Free first: a trial, or a free version",
    "north star": "Plan a quarter: goals, order, and what to leave out",
    "customer service": "What customers say: surveys and the NPS",
}


def test_usual_words_lead_to_a_plainer_title(page):
    page.click("#globalSearchBtn")
    for typed, found in TRADE.items():
        page.fill("#globalSearchInput", typed)
        page.locator("#globalSearchStatus", has_text=typed).wait_for(timeout=5000)
        assert found in page.inner_text("#globalSearchResults"), f"{typed}: {page.inner_text('#globalSearchResults')[:300]}"
