# jslib, pour la sécurité : J mesure du JavaScript dans Chrome et Firefox ; CSPJ une page avec sa politique
# (la mesure n'utilise pas eval, que la politique bloquerait) ; NJ et node : du code exécuté par Node.
import csslib
from jslib import *
csslib.PAGE=csslib.PAGE.replace("let v;","let v;if(t.raw){await new Promise(r=>setTimeout(r,250));out.push(f.contentWindow.OUT.join(', '));f.remove();continue}")
assert 't.raw' in csslib.PAGE
def raw(name,s,want): T.append(dict(name=name,html='<!doctype html>'+HEAD+src(s),expr='',raw=True,want=want))
def CSPJ(p,s,ch,ex,want=None): raw(p,s,ch[0] if want is None else want);return JV(p,s,ch,ex,'html')
def node(name,s,want):
    o=subprocess.run(['node','-e',src(s)],capture_output=True,text=True,encoding='utf-8');g=', '.join(o.stdout.strip().split('\n'))
    print('node','conforme' if g==want else f'≠ {name[:60]} | voulu {want} | mesuré {g} {o.stderr[-300:]}')
def NJ(p,s,ch,ex,want=None): node(p,s,ch[0] if want is None else want);return JV(p,s,ch,ex,'js')
def TX(p,s,ch,ex): return JV(p,s,ch,ex,'text')
def TC(sc,s,steps,ex): return JC(sc,s,steps,ex,'text')
def fin(uid,title,desc): measure();done(uid,'secu-pro',title,desc,'secu','secu-w4','web-expert')
