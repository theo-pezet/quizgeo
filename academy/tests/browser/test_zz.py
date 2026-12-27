V={"none":"overflow:visible;text-overflow:clip","hidden":"overflow:hidden","clip":"overflow:clip","contain":"contain:paint","contain-inline":"contain:inline-size","both":"overflow:hidden;contain:paint","inline":"display:inline-block","flex":"display:flex","appear":"appearance:none;overflow:hidden","maxw":"max-width:100%","nowrap":"white-space:normal"}
def test_z(browser, base_url):
    c=browser.new_context(viewport={"width":390,"height":844}); p=c.new_page(); p.set_default_timeout(15000)
    p.goto(base_url); p.wait_for_selector("#nav button",state="attached"); p.wait_for_timeout(1000)
    p.locator('[data-action="mission"]:visible').first.click(); p.locator("[data-action^='py-pjshow-']:visible").first.click(); p.wait_for_selector("#pyNewTemplate")
    p.select_option("#pyNewTemplate",index=8); p.wait_for_timeout(100)
    for k,v in V.items():
        p.evaluate("(v)=>{document.querySelector('#pyNewTemplate').style.cssText=v}",v)
        print("LOOK",k,p.evaluate("[document.documentElement.scrollWidth, document.querySelector('#main').scrollWidth, document.querySelector('#pyNewTemplate').scrollWidth]"))
        print("LOOK2", p.evaluate("(()=>{let e=document.querySelector('#pyNewTemplate');const o=[];while(e){o.push(e.tagName+'.'+e.className+':'+e.scrollWidth+'/'+e.clientWidth+':'+getComputedStyle(e).overflowX);e=e.parentElement}return o.join(' ')})()")) if k=="none" else None
    for par in ["overflow:hidden","overflow:clip","contain:paint"]:
        p.evaluate("(v)=>{document.querySelector('#pyNewTemplate').style.cssText='';document.querySelector('#pyNewTemplate').parentElement.style.cssText=v}",par)
        print("LOOK parent",par,p.evaluate("document.documentElement.scrollWidth"))
