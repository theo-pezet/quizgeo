# csslib, avec du JavaScript affiché : le code montré est exécuté dans Chrome et Firefox, et sa console relue.
# J mesuré ; JC cas avec code ; mem : mémoire réellement libérée (Node, donc V8 seulement) ; real : vrai clic de souris.
# L'ordinateur des mesures est à New York (dates locales).
import json,os,shutil,subprocess,tempfile,time,urllib.request
os.environ['TZ']='America/New_York'
import csslib
from csslib import *
HEAD='''<script>var OUT=[];console.log=(...a)=>OUT.push(a.map(String).join(' '));
onerror=(m,s,l,c,e)=>{OUT.push('Uncaught '+(e?e.name:m));return true};
onunhandledrejection=e=>{OUT.push('Unhandled '+e.reason.message);e.preventDefault()}</script>'''
def html(s,pre='',post=''):
    s=src(s);return '<!doctype html><body>'+HEAD+(f'<script>{pre}</script>' if pre else '')+(s if s.startswith('<') else f'<script>{s}\n</script>')+(f'<script>{post}</script>' if post else '')
def js(name,s,want,pre='',post='',wait=80,expr="OUT.join(', ')"):
    T.append(dict(name=name,html=html(s,pre,post),expr=f'(await new Promise(r=>setTimeout(r,{wait})),{expr})',want=want))
def jcode(s,lang=None): return dict(lang=lang or ('html' if s.strip().startswith('<') else 'js'),src=src(s))
def JV(p,s,ch,ex,lang=None): return dict(Q(p,ch,ex),code=jcode(s,lang))
def J(p,s,ch,ex,want=None,**k):
    js(p,s,ch[0] if want is None else want,**k);return JV(p,s,ch,ex)
def JC(sc,s,steps,ex,lang=None): return dict(K(sc,steps,ex),code=jcode(s,lang))
def mem(name,s,want):
    # W : liste de WeakRef posées par le code ; résultat : combien d'objets survivent au nettoyage
    p="const vm=require('vm');vm.runInThisContext("+json.dumps('var W=[];'+s)+");(async()=>{for(let i=0;i<5;i++){await new Promise(r=>setTimeout(r,20));gc()}console.log(vm.runInThisContext('W').filter(w=>w.deref()).length)})()"
    o=subprocess.run(['node','--expose-gc','-e',p],capture_output=True,text=True);g=o.stdout.strip()
    print('mémoire',name[:60],'conforme' if g==str(want) else f'≠ voulu {want} mesuré {g} {o.stderr[-300:]}')
# actions de souris, et non « element/click » : Firefox simule ce dernier par un script, ce qui change l'ordre des promesses
def real(name,s,want):
    d=tempfile.mkdtemp();f=os.path.join(d,'p.html');open(f,'w').write(html(s));u='file://'+f
    p=f"const{{chromium}}=require('playwright');(async()=>{{const b=await chromium.launch(),g=await b.newPage();await g.goto({json.dumps(u)});await g.click('button');console.log(await g.evaluate(()=>OUT.join(', ')));await b.close()}})()"
    r={'chrome':subprocess.run(['node','-e',p],capture_output=True,text=True).stdout.strip() or None,'firefox':None}
    gd=os.path.expanduser('~/.cache/firefox-conda/bin/geckodriver')
    if os.path.isfile(gd):
        pr=subprocess.Popen([gd,'--port','4555'],stdout=subprocess.DEVNULL,stderr=subprocess.DEVNULL,start_new_session=True);time.sleep(1)
        def c(path,body):
            q=urllib.request.Request('http://127.0.0.1:4555/session'+path,json.dumps(body).encode(),{'Content-Type':'application/json'})
            return json.loads(urllib.request.build_opener(urllib.request.ProxyHandler({})).open(q,timeout=40).read())['value']
        try:
            i='/'+c('',{'capabilities':{'alwaysMatch':{'moz:firefoxOptions':{'binary':browser('firefox'),'args':['-headless']}}}})['sessionId']
            c(i+'/url',{'url':u});e=c(i+'/element',{'using':'css selector','value':'button'})
            c(i+'/actions',{'actions':[{'type':'pointer','id':'m','actions':[{'type':'pointerMove','x':0,'y':0,'origin':e},{'type':'pointerDown','button':0},{'type':'pointerUp','button':0}]}]});time.sleep(.3);r['firefox']=c(i+'/execute/sync',{'script':"return OUT.join(', ')",'args':[]})
        finally: stop(pr)
    for n,g in r.items(): print('vrai clic',n,'conforme' if g==want else 'NON VÉRIFIÉ' if g is None else f'≠ voulu {want} mesuré {g}')
    shutil.rmtree(d,ignore_errors=True)
