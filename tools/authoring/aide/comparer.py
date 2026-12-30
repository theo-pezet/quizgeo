# comparer.py <ancien units.extra.json> : rien ne doit bouger sauf les textes (clés, ordre, nombre, niveaux)
import json
a=json.load(open(__import__('sys').argv[1],encoding='utf8'));b=json.load(open('src/data/units.extra.json',encoding='utf8'))
ch=set();txt=0;ans=0
KEEP={'id','key','slug','term','kind','level','answer','lang','unit','subjectId','topic','world','title'}
def w(x,y,p):
    global txt
    assert type(x)==type(y),p
    if isinstance(x,dict):
        assert list(x)==list(y),(p,list(x),list(y))
        for k in x:
            if k in KEEP and not isinstance(x[k],(dict,list)) and x[k]!=y[k]: print('CLÉ/POSITION',p,k,x[k],y[k])
            w(x[k],y[k],p+(k,))
    elif isinstance(x,list):
        assert len(x)==len(y),(p,len(x),len(y))
        for i,(u,v) in enumerate(zip(x,y)):w(u,v,p+(i,))
    elif x!=y: txt+=1;ch.add(p[:2])
w(a,b,());print('structure identique ; textes changés',txt,'; endroits',sorted(ch,key=str))
