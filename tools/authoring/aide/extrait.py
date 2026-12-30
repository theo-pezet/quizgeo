# extrait.py <fichier de relecture> <cartes : 1,2> <questions : 3A,4B> : extrait le texte relu
import re,sys
f,cs,qs=sys.argv[1:4];s=open('dist/relecture/'+f,encoding='utf8').read()
for k in cs.split(','):
    print(re.search(rf'^CARTE {k} :.*?(?=\n\n)',s,re.M|re.S).group(),'\n')
for k in qs.split(','):
    n,L=k[:-1],k[-1]
    print(re.search(rf'^(Q|CAS ){n} {L} :.*?(?=\n\n(Q|CAS |=|FIN))',s,re.M|re.S).group(),'\n')
