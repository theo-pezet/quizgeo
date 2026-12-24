# paires de cartes proches non relues : pairs.py <dossier export> <unités…> ; --ok les enregistre comme distinctes, APRÈS relecture
import itertools,json,re,sys
D=sys.argv[1];us=[a for a in sys.argv[2:] if a!='--ok'];rd=lambda p:json.load(open(p,encoding='utf-8'))
C=rd('src/data/confusables.json');P=rd('src/data/pair-review.json');T={c['id']:c for c in rd(D+'/cards.en.json')}
done={tuple(sorted(p)) for k in P for p in P[k]};cards={}
for e in rd(D+'/exercises.en.json'):
    if e['unitId'] in us and e.get('cardId'): cards.setdefault(e['unitId'],set()).add(e['cardId'])
new=set()
for u,cs in cards.items():
    for a,b in itertools.combinations(sorted(cs),2):
        if (b in C.get(a,[]) or a in C.get(b,[])) and (a,b) not in done: new.add((a,b))
if '--ok' in sys.argv:
    for p in new: P['distinct'].append(list(p))
    for k in P: P[k].sort()
    raw=open('src/data/pair-review.json','rb').read();crlf=b'\r\n' in raw
    s=json.dumps(P,ensure_ascii=False,indent=1)
    s=re.sub(r'\[\n\s+("[^"]+"),\n\s+("[^"]+")\n\s+\]',r'[\1, \2]',s)
    open('src/data/pair-review.json','w',encoding='utf-8',newline='\r\n' if crlf else '\n').write(s+'\n')
print(len(new))
for a,b in sorted(new): print(a,b)
