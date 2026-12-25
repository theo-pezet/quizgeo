"""What is written on a navigation button starts its name: voice control says it."""


def test_the_name_of_a_button_starts_with_its_words(page):
    for width in (1280, 390):
        page.set_viewport_size({"width": width, "height": 850})
        wrong = page.evaluate("""() => [...document.querySelectorAll('button')].filter((b) => b.offsetParent).map((b) => {
          const clean = (t) => t.replace(/[^\\p{L}\\p{N}]+/gu, ' ').trim().toLowerCase();
          const shown = clean([...b.querySelectorAll('strong, span:not(.sr), small')].map((e) => [...e.childNodes].filter((n) => n.nodeType === 3).map((n) => n.data).join(' ')).join(' ') || b.textContent);
          const name = clean(b.getAttribute('aria-label') ?? b.textContent);
          return shown && !name.includes(shown.split(' ')[0]) || !name ? b.outerHTML.slice(0, 160) : null;
        }).filter(Boolean)""")
        assert wrong == [], width
    assert page.errors == []
