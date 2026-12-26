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
