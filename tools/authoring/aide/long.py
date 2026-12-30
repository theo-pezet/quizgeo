# long.py <unité…> : bonnes réponses trop longues, choix en double, cartes trop longues
import json,sys
for f in sys.argv[1:]:
    d=json.load(open(f'tools/units/web-expert/{f}.json',encoding='utf8'));n=t=0
    def w(o):
        global n,t
        if isinstance(o,dict):
            c=o.get('choices')
            if c:
                L=[len(x) for x in c];t+=1;n+=L[0]>max(L[1:])
                if L[0]>1.25*max(L[1:]):print('LONG',f,L,c[0])
                if len(set(c))!=len(c):print('DOUBLE',c)
            for k in('definition','back','def','text'):
                v=o.get(k)
                if isinstance(v,str) and len(v)>298:print('CARTE',f,len(v),v[:50])
            for v in o.values():w(v)
        elif isinstance(o,list):
            for v in o:w(v)
    n=t=0;w(d);print(f,'plus longue',n,'/',t)
