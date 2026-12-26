"""Between the phone and the wide screen: a tablet, held in both directions."""


def test_the_menu_of_a_tablet_has_words(page):
    """It showed seven icons and no word. A finger has no tooltip."""
    words = ["Today", "Learn", "Missions", "Passport", "Library", "Backup", "Settings"]
    for size in ("16px", "32px"):
        page.evaluate("(s) => { document.documentElement.style.fontSize = s; }", size)
        for width, height in ((768, 1024), (1024, 768), (1024, 480)):
            page.set_viewport_size({"width": width, "height": height})
            items = page.locator("#nav button").evaluate_all(
                "(all) => all.map((b) => { const r = document.createRange(); r.selectNodeContents(b.querySelector('span')); const w = r.getBoundingClientRect(), box = b.getBoundingClientRect(); return [b.innerText.trim(), w.left >= box.left && w.right <= box.right, box.height]; })")
            assert [text for text, _, _ in items] == words, (size, width, items)
            assert all(inside and tall >= 44 for _, inside, tall in items), (size, width, items)
        page.locator("#nav button").last.scroll_into_view_if_needed()
        page.locator("#nav button").last.click()
        assert "Settings" in page.locator("#crumb").inner_text()
