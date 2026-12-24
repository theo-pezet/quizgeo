# lib.py + CSS : chaque réponse W/T est mesurée dans Chrome puis Firefox, sur le code affiché
import glob,http.server,json,os,shutil,subprocess,sys,tempfile,threading
from lib import *
import lib
T=[]
def src(s):
    s=s.strip('\n')
    for l in s.split('\n'):
        if len(l)>38: print('LARGE',len(l),l,file=sys.stderr)
    return s
def split(s):
    L=s.split('\n');i=next((i for i,l in enumerate(L) if l.startswith('<')),len(L))
    return '\n'.join(L[:i]),'\n'.join(L[i:])
def test(name,s,expr,want,pre=''):
    c,h=split(src(s));T.append(dict(name=name,html=f'<!doctype html><style>body{{margin:0;font:16px/20px sans-serif}}{pre}\n{c}</style>{h}',expr=expr,want=want))
def code(s): return dict(lang='css',src=src(s))
def V(p,s,ch,ex): return dict(Q(p,ch,ex),code=code(s))
def W(p,s,expr,ch,ex,want=None,pre=''):
    test(p,s,expr,ch[0] if want is None else want,pre);return V(p,s,ch,ex)
def KC(sc,s,steps,ex,tests=(),pre=''):
    for e,w in tests: test(sc[:50]+' :: '+e[:60],s,e,w,pre)
    return dict(K(sc,steps,ex),code=code(s))
PAGE='''<!doctype html><meta charset=utf-8><body><script>
(async()=>{const T=await(await fetch('/t')).json(),out=[];
for(const t of T){const f=document.createElement('iframe');f.style='width:800px;height:600px;border:0';
 await new Promise(r=>{f.onload=r;f.srcdoc=t.html;document.body.append(f)});let v;
 try{v=await f.contentWindow.eval(`(async()=>{const $=s=>document.querySelector(s),r=s=>$(s).getBoundingClientRect(),px=n=>Math.round(n)+' px',w=s=>px(r(s).width),h=s=>px(r(s).height),cs=(s,p)=>getComputedStyle($(s))[p],at=(x,y)=>document.elementFromPoint(x,y)?.className||document.elementFromPoint(x,y)?.tagName;const tick=()=>new Promise(r=>setTimeout(r,60));return await(${t.expr})})()`)}catch(e){v='ERR '+e}
 out.push(v);f.remove()}
await fetch('/r',{method:'POST',body:JSON.stringify(out)});document.title='ok'})()</script>'''
def stop(pr):
    if os.name=='nt': subprocess.run(['taskkill','/F','/T','/PID',str(pr.pid)],capture_output=True)
    else: os.killpg(pr.pid,9);pr.wait()
def browser(*names):
    # Windows, puis le PATH, puis Firefox de conda-forge, puis Playwright (voir setup.sh)
    home=os.path.expanduser('~/.cache/ms-playwright/')
    for n in names:
        for p in [n,shutil.which(n),os.path.expanduser('~/.cache/firefox-conda/bin/')+n]+sorted(glob.glob(home+n),reverse=True):
            if p and os.path.isfile(p): return p
def measure():
    got=[];ev=threading.Event()
    class H(http.server.BaseHTTPRequestHandler):
        def log_message(s,*a):pass
        def do_GET(s):
            b=(json.dumps(T) if s.path=='/t' else PAGE if s.path=='/' else '').encode()
            s.send_response(200);s.send_header('Content-Type','application/json' if s.path=='/t' else 'text/html');s.end_headers();s.wfile.write(b)
        def do_POST(s):
            got.append(json.loads(s.rfile.read(int(s.headers['Content-Length']))));s.send_response(200);s.end_headers();ev.set()
    srv=http.server.ThreadingHTTPServer(('127.0.0.1',0),H);threading.Thread(target=srv.serve_forever,daemon=True).start()
    url=f'http://127.0.0.1:{srv.server_port}/'
    for n,cmd in (('chrome',[browser('C:/Program Files/Google/Chrome/Application/chrome.exe','google-chrome','chromium','chromium-*/chrome-linux*/chrome'),'--headless=new','--disable-gpu','--enable-blink-features=ComputedAccessibilityInfo','--no-first-run',*([] if os.name=='nt' else ['--no-sandbox']),'--window-size=1000,800','--user-data-dir={p}',url]),
                  ('firefox',[browser('C:/Program Files/Mozilla Firefox/firefox.exe','firefox','firefox-*/firefox/firefox'),'--headless','--no-remote','--profile','{p}',url])):
        if not cmd[0]: print(n,'ABSENT : réponses NON vérifiées dans ce navigateur');continue
        p=tempfile.mkdtemp();ev.clear();got.clear()
        pr=subprocess.Popen([c.replace('{p}',p) for c in cmd],stdout=subprocess.DEVNULL,stderr=subprocess.DEVNULL,start_new_session=True)
        ok_=ev.wait(50);stop(pr)
        if not ok_: print(n,'PAS DE RÉPONSE');continue
        bad=0
        for t,g in zip(T,got[0]):
            if g!=t['want']: bad+=1;print(n,'≠',t['name'][:70],'| voulu',t['want'],'| mesuré',g)
        print(n,len(T)-bad,'/',len(T),'conformes')
        shutil.rmtree(p,ignore_errors=True)
