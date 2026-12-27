def test_z(browser, base_url):
    c=browser.new_context(viewport={"width":390,"height":844}); p=c.new_page(); p.set_default_timeout(10000)
    p.goto(base_url); p.wait_for_selector("#nav button",state="attached"); p.wait_for_timeout(1000)
    p.evaluate("(()=>{const b=document.createElement('button');b.dataset.action='py-pjshow-harbor-pine-move';document.querySelector('#main').append(b);b.click()})()")
    p.wait_for_timeout(1500)
    def look(w):
        print("LOOK",w,p.inner_text("h1"),p.evaluate("""()=>[document.documentElement.scrollWidth,[...document.querySelectorAll('#main *')].filter(e=>e.getBoundingClientRect().right>391).map(e=>[e.tagName,e.id,e.className,Math.round(e.getBoundingClientRect().right)]),getComputedStyle(pyNewTemplate).maxWidth]"""))
    look("start")
    n=p.locator("#pyNewTemplate option").count()
    for i in range(n):
        p.select_option("#pyNewTemplate",index=i); p.wait_for_timeout(50); look(i)
    ids=p.locator("#main button[data-action^='py-pjguide']").evaluate_all("l=>l.map(e=>e.dataset.action)")
    for a in ids:
        q=p.locator(f"[data-action='{a}']")
        if q.count(): q.first.evaluate("e=>e.click()"); p.wait_for_timeout(200); look(a)
    p.click("[data-action='py-pjnew']"); p.wait_for_timeout(500); look("noname")
    p.fill("#pyNewName","a"*40); p.select_option("#pyNewTemplate",index=n-1); look("long"); p.click("[data-action='py-pjnew']"); p.wait_for_timeout(1500); look("made") if p.locator("#pyNewTemplate").count() else None
