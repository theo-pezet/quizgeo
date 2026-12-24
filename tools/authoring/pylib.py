# lib.py + code : R exécute le programme et vérifie que la bonne réponse est bien la sortie
import io,contextlib
from lib import *
def src(s):
    s=s.strip('\n')
    for l in s.split('\n'):
        if len(l)>38: print('LARGE',len(l),l,file=__import__('sys').stderr)
    return s
def run(s):
    o=io.StringIO()
    with contextlib.redirect_stdout(o): exec(compile(src(s),'q','exec'),{'__name__':'q'})
    return o.getvalue().strip()
def V(p,s,ch,ex,lang='python'): return dict(Q(p,ch,ex),code=dict(lang=lang,src=src(s)))
def R(p,s,ch,ex):
    out=run(s);assert out==ch[0],(out,ch[0])
    return dict(V(p,s,ch,ex),output=out)
def KC(sc,s,steps,ex,lang='python'): return dict(K(sc,steps,ex),code=dict(lang=lang,src=src(s)))

import os as _os
_run0=run
def run(*a,**k):
    c=_os.getcwd()
    try: return _run0(*a,**k)
    finally: _os.chdir(c)

import ast as _ast,textwrap as _tw
def lang_of(s):
    L=[l for l in s.splitlines() if l.strip()]
    if any(l.startswith(('SELECT','ALTER TABLE','CREATE TABLE')) for l in L):return 'sql'
    if all(l.lstrip().startswith('#') for l in L) or L[0].startswith(('{','-- ','# requirements')):return 'text'
    try:compile(_tw.dedent(s),'x','exec',_ast.PyCF_ALLOW_TOP_LEVEL_AWAIT);return 'python'
    except SyntaxError:return 'text'
_KC0,_V0=KC,V
def KC(*a,**k):
    r=_KC0(*a,**k);r['code']['lang']=lang_of(r['code']['src']);return r
def V(*a,**k):
    r=_V0(*a,**k);r['code']['lang']=lang_of(r['code']['src']);return r
