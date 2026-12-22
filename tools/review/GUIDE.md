# Écrire et corriger le contenu

But de l'app : **quelqu'un qui finit un chapitre est expert de la théorie de ce
sujet.** Vingt questions ne suffisent pas si elles tournent autour de cinq
notions. La pratique se fait ailleurs (le SaaS Skill Trail).

## Avant d'écrire : la liste des notions

1. Lister ce qu'un expert du sujet sait, sans regarder les questions
   existantes : vocabulaire, mécanismes, chiffres et seuils, règles des
   plateformes, erreurs fréquentes, cas limites, choix et compromis.
2. Vérifier chaque fait sur la source officielle, et noter l'adresse et la
   date de lecture dans la proposition de chapitre.
3. Une notion = une question au moins. Dix formulations de la même notion
   comptent pour une.

## Écrire la question

- Tout en anglais, tutoiement implicite (« you »), une seule bonne réponse
  défendable.
- Au moins la moitié des nouvelles questions sont des situations, des calculs,
  des erreurs à repérer, pas des définitions.
- Un piège est une **vraie idée reçue** ou une notion voisine, du même sujet.
  Jamais une absurdité (« Browsers ignore regex ») : elle s'élimine sans savoir.
- La bonne réponse n'est pas la plus longue ni la plus détaillée. Elle est
  parfois la plus longue, comme les autres : ne pas créer l'indice inverse.
- Chaque variante a sa propre explication, qui dit pourquoi, pas seulement quoi.
- Pas de tiret cadratin, pas de backticks, pas de « ... » (écrire « … »).
- Ne jamais renommer une clé ni un identifiant : la progression y est rattachée.

## Corriger des choix de réponse

    python3 tools/review/apply_fixes.py corrections.txt

Une ligne par correction, format décrit en tête du script. Si le choix corrigé a
une explication `whyWrong`, elle doit rester vraie.

## Cartes proches

`src/data/confusables.json` liste les cartes qu'on confond (matière des duels).
Pour chaque paire proche d'un même chapitre, décider dans
`src/data/pair-review.json` :

- `distinct` : proches mais différentes (TCPA et TROAS). Excellents pièges.
- `ambiguous` : même sens, l'une répondrait à la question de l'autre. Jamais
  proposées ensemble.

## Contrôler

    npm run content:check

Rien n'entre dans l'app tant que cette commande échoue.
