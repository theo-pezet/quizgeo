import json
from collections import Counter
C=[];X=[]
def card(slug,term,d,ex,alt): C.append(dict(slug=slug,level='avance',term=term,definition=d,example=ex,alts=[alt]))
def Q(p,ch,ex): return dict(prompt=p,choices=ch,explain=ex)
def q(a,*vs): X.append(dict(kind='qcm',**a,variants=list(vs)))
def S(p,ch,f): return dict(prompt=p,choices=ch,feedback=f)
def flat(sc):
    # l'app n'affiche pas les tableaux : une ligne de tableau devient une puce
    out=[];h=None
    for l in sc.split('\n'):
        if l.startswith('|'):
            c=[x.strip().replace('**','') for x in l.strip('|').split('|')]
            if h is None: h=c
            elif not c[0].startswith('---'): out.append('- '+c[0]+': '+', '.join((a+' '+b).strip() for a,b in zip(h[1:],c[1:]) if b!='–').replace(', (',' ('))
        else: h=None;out.append(l)
    return '\n'.join(out)
def K(sc,steps,ex): return dict(scenario=flat(sc),steps=steps,explain=ex)
def case(title,a,b): X.append(dict(kind='case',title=title,**a,variants=[b]))
def ok(a,b,tol=None): assert abs(a-b)<=(tol if tol is not None else (0.51 if abs(b)>50 else 0.006)),(a,b)
def done(uid,topic,title,desc,subject,world,folder='web-expert'):
    json.dump(dict(unit=dict(id=uid,subjectId=subject,topic=topic,world=world,title=title,description=desc),cards=C,exercises=X),open(f'tools/units/{folder}/{uid}.json','w',encoding='utf-8',newline='\n'),ensure_ascii=False,indent=1)
    won=tot=0
    for n,x in enumerate(X,1):
        for v in [x]+x['variants']:
            for s in ([v] if x['kind']=='qcm' else v['steps']):
                ch=s['choices'];L=[len(c) for c in ch];w=max(L[1:]);tot+=1
                if L[0]==max(L):won+=1/L.count(max(L))
                if L[0]>1.25*w:print('LONG',n,s['prompt'][:60],L)
                if len(set(ch))<4:print('DUP',n,s['prompt'][:60])
    print(uid,len(C),Counter(x['kind'] for x in X),'plus longue',round(won/tot,2),tot)
