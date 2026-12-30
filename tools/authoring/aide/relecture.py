# relecture.py <unité…> : écrit dist/relecture/relecture-<unité>.txt, à donner à ChatGPT
import json,os,sys
ALL={u['unit']['id']:u for u in json.load(open('src/data/units.extra.json',encoding='utf8'))['units']}
D='dist/relecture/';os.makedirs(D,exist_ok=True)
INTRO='''RELECTURE D'UN CHAPITRE DE QUIZ : « {t} »

Tu es un développeur Web senior, exigeant et honnête. Relis ce chapitre expert d'une application d'apprentissage. Le contenu est en anglais simple, volontairement ; l'élève est francophone.

Cherche SEULEMENT les vrais problèmes, dans cet ordre :
1. Une réponse marquée [BONNE] qui est fausse, ou vraie seulement sous une condition que l'énoncé ne donne pas.
2. Une réponse marquée [fausse] qui pourrait aussi être juste.
3. Une explication ou une carte fausse, périmée ou trop absolue.
4. Un énoncé où manque la condition qui rend la réponse certaine, un énoncé ambigu, ou qui ne se comprend pas seul (les versions A et B sont montrées séparément).
5. Pour les questions de décision : un avis que beaucoup d'experts contesteraient. Dis pourquoi.

Règles :
- Le contexte est décembre 2026. Si tu n'es pas sûr d'un fait récent, dis-le au lieu de l'affirmer.
- Pour du code, déroule-le pas à pas avant de contester un résultat : la plupart des résultats de code ont été mesurés dans Chrome et Firefox. Safari et les lecteurs d'écran n'ont pas été testés.
- Ne propose pas de changer l'ordre ou le nombre des questions, ni d'en ajouter. Ne commente pas le style.
- La bonne réponse est placée en premier ici ; l'application mélange l'ordre. Ce n'est pas un défaut.
- Ne signale pas un cas extrême qui ne change ni la réponse ni ce que l'élève retient.
- Ne me fais pas de compliments. S'il n'y a rien à signaler dans une partie, écris « rien à signaler ».
- Relis TOUT, jusqu'à la ligne « FIN DU CHAPITRE ». Si tu n'as pas pu tout lire, dis où tu t'es arrêté.

Réponds en français. Pour chaque problème :
[identifiant, par exemple « {t}, Q12 B »] - gravité (faux / discutable / ambigu)
Problème : une ou deux phrases.
Preuve : raisonnement ou lien vers une source officielle.
Correction proposée : le nouveau texte, en anglais simple, de longueur proche.

Écris tout ton rapport dans un fichier .md téléchargeable, et affiche-le aussi en entier dans la conversation.
Termine par la liste des identifiants signalés, du plus grave au moins grave.

'''
def code(c): return '' if not c else f"\nCode ({c['lang']}):\n"+'\n'.join('    '+l for l in c['src'].split('\n'))
def ch(cs,a): return '\n'.join(f"  {'[BONNE]' if i==a else '[fausse]'} {c}" for i,c in enumerate(cs))
for n,u in enumerate(sys.argv[1:],1):
    d=ALL[u];t=d['unit']['title']
    o=[INTRO.format(t=t,n=n),'='*20+' CARTES '+'='*20];nb=0
    for i,c in enumerate(d['cards'],1): o.append(f"\nCARTE {i} : {c['term']}\n{c['definition']}\nExample: {c['example']}\nShort version: {' / '.join(c.get('alts',[]))}")
    o.append('\n'+'='*20+' QUESTIONS '+'='*20);nc=0
    for k,e in enumerate(d['exercises'],1):
        assert e['key']==f'{u}:x:{k}'
        vs=[e]+e.get('variants',[]);nb+=len(vs)
        if e['kind']=='case':
            if not nc: o.append('\n'+'='*20+' CAS LONGS '+'='*20)
            nc+=1
            for L,v in zip('AB',vs):
                o.append(f"\nCAS {k} {L} : {e['title']}\n{v['scenario']}{code(v.get('code'))}")
                for j,s in enumerate(v['steps'],1): o.append(f"Decision {j}: {s['prompt']}\n{ch(s['choices'],s['answer'])}\n  Explanation: {s['feedback']}")
                o.append(f"Conclusion: {v['explain']}")
        else:
            for L,v in zip('AB',vs): o.append(f"\nQ{k} {L} : {v['prompt']}{code(v.get('code'))}\n{ch(v['choices'],v['answer'])}\n  Explanation: {v['explain']}")
    o.append('\nFIN DU CHAPITRE\n');s='\n'.join(o)
    f=D+f"relecture-{u[:-2]}.txt";open(f,'w',encoding='utf8').write(s)
    print(f,'|',t,'|',len(d['cards']),'cartes',len(d['exercises'])-nc,'questions',nc,'cas',nb,'versions',len(s),'caractères')
