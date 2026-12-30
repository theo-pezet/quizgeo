# voir.py <script sans .py> <n° cartes> <n° questions> : montre la source de ces cartes et questions
import ast,sys
f,cs,qs=sys.argv[1:4];s=open(f'tools/authoring/{f}.py',encoding='utf8').read();c=0;e=0
C=set(map(int,cs.split(',')));Qs=set(map(int,qs.split(',')))
for n in ast.parse(s).body:
    if isinstance(n,ast.Expr) and isinstance(n.value,ast.Call) and isinstance(n.value.func,ast.Name):
        k=n.value.func.id;t=ast.get_source_segment(s,n)
        if k=='card':
            c+=1
            if c in C: print(f'#C{c}',t)
        if k in('q','case'):
            e+=1
            if e in Qs: print(f'#{e}',t)
