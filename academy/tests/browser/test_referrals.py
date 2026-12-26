"""Customers who bring customers: the three exercises on a phone, then the two usual mistakes."""
from conftest import act, saved
from test_lessons import fill_expected, open_lesson


def test_the_three_exercises_of_the_referral_lesson(page):
    open_lesson(page, "customer", "cust.referrals")
    assert "word of mouth" in page.locator("#main").inner_text()
    act(page, "l-tab-practice")
    page.set_viewport_size({"width": 390, "height": 844})
    for item in ("cost", "extra", "waves"):
        act(page, f"l-item-cust.referrals|{item}")
        fill_expected(page, f"ex:cust.referrals/{item}")
        assert page.evaluate("document.documentElement.scrollWidth") <= 390, item
        page.click("#item button.primary")
        assert "incorrect" not in page.locator("#review").inner_text(), item
    results = [a for a in saved(page)["attempts"] if a["lessonId"] == "cust.referrals"]
    assert len(results) == 3 and all(set(a["results"].values()) == {"correct"} for a in results)
    assert page.errors == []


def test_the_voucher_that_is_never_used_is_explained(page):
    open_lesson(page, "customer", "cust.referrals")
    act(page, "l-tab-practice")
    act(page, "l-item-cust.referrals|cost")
    seed = saved(page)["pending"]["ex:cust.referrals/cost"]["caseId"].split("-")[-1]
    raw = page.evaluate("(seed) => import('/exercises/referrals.mjs').then((m) => m.referralCost(Number(seed)).raw)", seed)
    page.fill('#item input[name="friends"]', str(raw["customers"] * raw["share"] * raw["each"] // 100))
    page.fill('#item input[name="one"]', str(raw["off"] + raw["voucher"]))
    page.locator('#item input[type="radio"]').first.check()
    page.click("#item button.primary")
    text = page.locator("#review").inner_text()
    assert "Only some of them order" in text and "Some vouchers are never used" in text, text
