# JOURNAL

## 2026-12-24
- Point de départ vérifié : SHA de #57, #58, QA7 et du tag conformes au mandat ; ascendance linéaire. Suite Node à `3d870c9` : 413/413.
- #57 fusionnée (`f7973e0`), puis #58 (`4edf9a1`). Arbre obtenu identique à `3d870c9`.
- ATLAS-HOST-01 : activation hébergée par descripteur (`4036c4c`). Tests ATLAS et racine Academy : 293/293.
- Packaging QA8 à trois bundles (`5fe5830`). Build et vérification réussis ; 59 contrôles négatifs réussis.
- Test navigateur du vrai bundle : 5/5 sous Chromium. Deux premières versions de mes assertions étaient fausses (format de console ; page parente dont la CSP bloquait l'iframe avant le Runner) : tests corrigés, produit inchangé.
- Le CDN jsDelivr est refusé par le réseau de la session ; les paquets Pyodide viennent de l'archive GitHub officielle, SHA-256 conformes.
- La CI de #59 a d'abord été annulée par la limite de 15 minutes ; suite découpée (`05964d0`), puis verte. #59 fusionnée (`ce8763e`), CI de nouveau verte.
- Tag QA8 refusé deux fois par GitHub (403), y compris après une nouvelle demande d'accès en écriture. Non contourné.
- Module 4 écrit et testé. Défauts trouvés par mes propres tests et corrigés avant publication :
  - le correcteur acceptait parfois une limite fausse (11 lampes) ou un e-mail mal formé, selon le tirage ;
  - une récursion sans fin s'affichait comme une erreur ordinaire ;
  - une aide non enregistrée s'affichait quand même ;
  - la mise en page de l'espace de travail était cassée, et la page testée trop loin de l'éditeur sur téléphone.
- Un commit intermédiaire (`a994003`) a été poussé avec un test en échec, que ma commande masquait. Corrigé au commit suivant (`478d2dc`).
- Packaging QA9 (`1f37bf0`) : build, vérification, contrôles négatifs et test navigateur du bundle réussis.
- #60 fusionnée (`d247bf7`) après CI verte sur les trois moteurs. Théo a choisi QA9 directement, créé le tag et approuvé.
- QA9 en ligne à 18:07 UTC. Un contrôle a d'abord échoué (`/forms-dom.mjs` absent, propagation Cloudflare), puis réussi à la nouvelle tentative prévue par l'outil ; 43/43 au final.
- Modules 2 et 3 : une page par exercice (D-011), page réelle cliquable au Module 3, exemples exécutables au Module 2, erreurs avec le numéro de ligne.
- Today, Learn et la recherche couvrent les Modules 2 à 4 (D-012). Passeport ATLAS : explications courtes, références techniques en bas.
- Éditeurs : `===` s'affichait comme un seul signe. La première correction n'agissait pas dans l'éditeur (vu sur une capture) ; corrigée avec le Module 5, avec un test.
- Test écrit trop vite : il supposait quitter la page avant la fin des tests, alors qu'ils étaient déjà finis. Le test a été corrigé, pas le produit.
- Accessibilité : axe-core 4.10.2 (WCAG 2.0 à 2.2 A/AA et bonnes pratiques) sur 16 écrans, en clair, sombre et 390 px. Un premier passage, pages d'exercice à l'arrêt, ne trouvait rien. Refait avec les pages en marche : deux repères « main » imbriqués, corrigés. Plus aucune anomalie ensuite. Un défaut ajouté exprès est bien détecté. Lecteur d'écran NON TESTÉ.
- Chargement : -20 % grâce au préchargement (D-013).
- Module 5 « Lists and data » : 5 activités, 1 projet (D-014).
- Défaut trouvé par un test d'endurance avant publication : la page en direct se bloquait après environ 170 frappes. Corrigé, testé sur 1 500 frappes.
- PR 61 : débordement en largeur sur WebKit (moteur de l'iPhone), invisible sous Chromium et Firefox. En cours d'analyse.
