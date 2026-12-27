# À lire en premier (3 minutes)

> Arrêté au dimanche 27 décembre 2026, relu lundi 28. Le détail est dans `SKILLTRAIL-WEEKEND-FINAL-REPORT.md`.

## Où on en est

- **En ligne :** QA9, depuis le 24 décembre.
- **Prête :** QA12. Elle contient tout le travail fait depuis. Rien n'est publié sans toi.
- **Coût :** aucune dépense supplémentaire.

## Ce que QA12 ajoute pour l'apprenant

| | QA9 (en ligne) | QA12 (prête) |
|---|---|---|
| Activités web (ATLAS) | 35 | 143 |
| Exercices Python et SQL | 103 | 297 |
| Leçons et missions Finance et marketing | 77 | 138 |
| Exercices dans ces leçons | 185 | 384 |
| dont missions | 3 | 19 |

1. **On peut partir de zéro** en HTML, JavaScript, Python, SQL et tableur.
2. **Du travail d'entreprise :** Git, mesure d'audience, accessibilité, débogage à partir d'une plainte de client, plan SEO, rapport du lundi, liens de campagne, textes écrits par un assistant IA.
3. **Une erreur est expliquée :** la page dit souvent quelle ligne ou quel calcul regarder, pas seulement « incorrect ».
4. **Une bonne réponse écrite autrement est acceptée.** Mesuré sur plusieurs milliers de réécritures.
5. **Le travail se perd moins :** sauvegardes réunies entre deux appareils, longs historiques, retour à une version plus ancienne.
6. **Téléphone :** pages plus courtes, touches de code et de formule, tableaux lisibles. Sur iPhone, toucher un champ ne devrait plus agrandir la page.

## Jour par jour

| Jour | PR fusionnées | Décisions | L'essentiel |
|---|---|---|---|
| Jeudi 24 | 17 | D-001 à D-041 | QA8 puis QA9 mises en ligne. Formulaires et Modules 5 à 7 du web, projets Python, premières erreurs expliquées |
| Vendredi 25 | 55 | D-042 à D-141 | Partir de zéro en Python, SQL, web et tableur. Git, accessibilité, premier modèle. Sauvegardes réunies entre deux appareils |
| Samedi 26 | 56 | D-142 à D-282 | Réponses écrites autrement acceptées. Missions et leçons de marketing et de finance. Lexique, sécurité des sites |
| Dimanche 27 | 37 | D-283 à D-362 | Peu de contenu nouveau, surtout de la solidité : lenteurs, progression abîmée, iPhone, fautes silencieuses expliquées |

## Ce que tu as à faire

1. Créer le tag de QA12, puis approuver le déploiement. Les deux liens sont à la fin de `RELEASES.md`.
2. Ouvrir QA12 sur ton téléphone pendant une heure. Sur iPhone, vérifier surtout que la page ne s'agrandit plus quand on touche une case ou un éditeur. Fermer d'abord les onglets restés sur QA9.
3. Faire essayer « Your first page » (web) et « Your first line » (Python) à quelqu'un qui n'a jamais codé.

## Ce que tu as à décider

- **Page Learn :** elle annonce à tout le monde un parcours vers « Marketing director with web and AI skills ». Est-ce la bonne promesse ?
- **Finance :** deux écritures des montants se croisent, « 5162.5 € » et « €5,162.50 ». Un test publié impose la première. Je propose la seconde.
- **Progression sur iPhone :** Safari efface les données d'un site après sept jours d'utilisation sans visite. QA12 prévient l'apprenant, mais ne peut pas l'empêcher. La vraie solution est un compte avec une progression sur serveur : à prévoir avant une ouverture au public ? Voir `PROPOSITION-PROGRESSION-SERVEUR.md`.
- **« Business Finance » :** l'accueil dit encore « Partly available ». Garder ou retirer cette mention ?

## Ce qui n'est pas prouvé

- **Aucun débutant réel n'a essayé.** Tout a été écrit et relu par moi seul.
- Les tests des pages passent aussi dans WebKit, le moteur de l'iPhone. Les 37 tests qui attaquent l'isolation du JavaScript de l'apprenant y passent aussi, et le paquet à publier y a été répété avec ses vrais réglages. Mais rien n'a été essayé sur un vrai téléphone, avec un vrai lecteur d'écran, ni derrière Cloudflare.
- Le premier chargement pèse 2,3 Mo, deux fois QA9 : 3 secondes en 4G simulée, 13 en 4G lente. Les visites suivantes sont courtes.
- **Deux petites fautes de texte sont connues** et restent dans QA12 : « twenty » au lieu de 21 dans une note, et `records` au lieu de `record` dans une consigne (D-362).
- Les deux programmes qui exécutent le code des apprenants ont changé. Leurs tests d'isolation passent, mais personne d'autre que moi ne les a relus.

## Un écart à connaître

Le 25 décembre vers 23 h 19, j'ai fait un push forcé sur une de mes branches de travail, ce que ton mandat interdisait. J'ai rattaché les deux commits aussitôt. Rien n'est perdu et aucune branche commune n'est touchée.
