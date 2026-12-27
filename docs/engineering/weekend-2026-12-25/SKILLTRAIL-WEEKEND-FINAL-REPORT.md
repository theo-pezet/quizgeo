# SKILLTRAIL — RAPPORT FINAL DU WEEK-END

> **Arrêté au dimanche 27 décembre 2026.** Dernière mise à jour lundi 28. Pour une première lecture : `RECAP.md`. Le détail est dans `JOURNAL.md`, les choix dans `DECISIONS.md`, les versions dans `RELEASES.md`.
>
> Tout a été écrit et relu par la même personne, Claude. Aucune validation humaine indépendante n'a eu lieu.

## A. Synthèse

- **Demandé :** consolider les PR #57 et #58, les publier, écrire le Module 4 d'ATLAS, puis choisir la suite.
- **Obtenu :** QA9 est en ligne avec ATLAS jusqu'au Module 4. QA12 est préparée, non publiée : ATLAS du Module 0A (partir de zéro) au Module 12 (Git), dix nouveaux modules Python (premiers pas, SQL, modèles de langage), 45 leçons et 16 missions de finance et de marketing, l'aide aux erreurs, la suite proposée partout, des sauvegardes plus sûres. Les chiffres exacts sont dans `RECAP.md`.
- **État du produit :** les tests automatiques passent sur trois moteurs de navigateur. Personne n'a encore appris avec ces modules : c'est la première limite de tout ce travail.
- **Reste :** publier QA12, l'essayer sur un vrai téléphone, la faire essayer par un débutant.

## B. Traçabilité Git

- **Dépôt :** `theo-pezet/quizgeo`. **Branche d'intégration :** `academy/checkpoint-qa`.
- **Départ :** tête de #58, `3d870c9`. **En ligne :** `d247bf7` (QA9).
- **Versions figées :** `academy/qa10-ready` (`80f9b0b`), `academy/qa11-ready` (`8944d1b`), `academy/qa12-ready` (`184499c`).
- **Fusions :** toutes par commit de fusion.
- **Écart au mandat, à auditer :** le 25 décembre vers 23 h 19 (Paris), j'ai fait un push forcé sur ma branche de travail `claude/friday-98`, alors que réécrire l'histoire Git était interdit. Deux commits (`7c65571`, `451845d`) n'étaient plus atteignables ; je les ai rattachés aussitôt par une fusion et un push normal. Aucun contenu perdu, aucune branche commune ou publiée touchée. L'option a été retirée de mon script.

| PR | Fusion | Sujet |
|---|---|---|
| 57, 58 | `f7973e0`, `4edf9a1` | Passeport JavaScript, Module 3 |
| 59 | `ce8763e` | ATLAS hébergé, Runner JavaScript séparé, QA8 |
| 60 | `d247bf7` | Module 4, QA9 |
| 61, 62, 63 | `7abcc27`, `22d1a81`, `80f9b0b` | Une page par exercice, Modules 5 et 6, QA10 |
| 64 à 72 | `bf496b6` … `8944d1b` | Parcours « Run Harbor & Pine », pages courtes, projets Python, texte Finance, QA11 |
| 73 à 80 | `b65df25` … `f8c033a` | Module 7, téléphone, premières leçons, erreurs expliquées, Learn, passeport, listes |
| 81 | `4bb176b` | Module 8, exercices à refaire, historique HTML/CSS, Backup, QA12 |
| 83 à 85 | voir GitHub | Listes Finance, leçon avant la consigne, documentation Python, CI allégée (après QA12) |
| 86 | `4acd926` | Modules 2 et 3 : leçon d'abord, erreurs expliquées une fois ; paquet QA12 refait |
| 87 | `9fe2268` | Exemple d'abord dans les leçons des Modules 2 et 3 ; paquet QA12 refait |
| 88 | `a6cf3b9` | Correction de `py6.export` (v2), contrôle multi-tirages permanent, contrôles Python expliqués |
| 89 | `5212ac1` | Réponses négatives possibles sur téléphone (touche ±) |
| 90 | `7965344` | Questions : ni la longueur ni la place ne donnent la réponse |
| 91 | `b33173e` | Exercices de lecture Python réparés, choix Finance équilibrés |
| 92 | `71386f4` | Après une erreur, un nouveau cas ; toutes les pages Python contrôlées |
| 93 | `e7d3f08` | ATLAS : un long historique n'empêche plus la sauvegarde |
| 94 | `68c78cc` | Sauvegardes : un fichier exporté peut toujours être réimporté |
| 95 | `b3870f9` | Première sauvegarde suggérée, conservation demandée au navigateur |
| 96 | `e4b52a9` | Démarrage : plus de page vide pendant le chargement ou après un échec |
| 97 | `76c61eb` | Coupures réseau : ATLAS et Python retrouvent leur exécuteur |
| 98 | `ecc6aff` | CI : installation du navigateur et de Python plus robuste |
| 99 | `2c3af12` | Deux onglets : bouton « Use this tab », jamais deux écritures à la fois |
| 100 | `dedd33b` | Finance : 8 000 exercices tiennent là où 3 700 saturaient |
| 101 | `7ee90ea` | Finance : 25 exercices revus, anciennes versions gardées |
| 102 | `c27856c` | Bonnes réponses écrites autrement acceptées (Python v2, JavaScript moderne dans ATLAS) |
| 103 | `a0e42ce` | ATLAS : chaque ligne HTML ou CSS ignorée dit quoi écrire à la place |
| 104 | `be481dc` | Le cas de la livraison : une question, trois laboratoires (Finance, Python, ATLAS Module 9) |
| 105 | `a9f4a79` | Retour arrière plus sûr, 256 explications de Finance réécrites |
| 106 | `8e36b3e` | ATLAS Module 10 : clavier, focus et annonces |
| 107 | `c73e3cc` | Le clavier garde sa place dans Academy |
| 108 | `7ac4505` | ATLAS : long historique, horloge corrigée, vitesse |
| 109 | `a195b9a` | Bibliothèque : retour à l'exercice ouvert |
| 110 | `d19c10e` | Changement d'appareil : deux longs historiques, écran d'import clair |
| 111 | `f66b115` | Passeport lisible après des mois, deux appareils pleins réunis |
| 112 | `eb6a709` | Une réussite ne disparaît jamais de l'historique |
| 113 | `f33dea9` | Today propose la suite après une réussite |
| 114 | `b552bc2` | Une piste pour qui bloque, du vrai travail pour qui revient |
| 115 | `7f2329e` | Missions terminées et texte à la taille du navigateur |
| 116 | `bb8a63f` | Erreurs classiques nommées en Finance, contraste élevé |
| 117 | `0df6536` | Conseils Python justes, erreurs classiques dans toutes les cases de Finance |
| 118 | `452dbe4` | Conseils JavaScript et tableur : quoi écrire, et où est l'erreur |
| 119 | `2471ed9` | ATLAS Module 11 : déboguer à partir d'une plainte |
| 120 | `4642367` | Module SQL, premiers pas avec pandas et avec les données du web |
| 121 | `39ccdea` | Un premier modèle à la main, avant le module IA |
| 122 | `fcca525` | Premiers graphiques, aide aux erreurs, page Python plus courte, CI scientifique sur les PR |
| 123 | `fe09e64` | ATLAS Module 2B : listes et objets pas à pas |
| 124 | `ca0ff64` | Plans de projet ATLAS et module Python texte et motifs |
| 125 | `93df61a` | Python : premières statistiques |
| 126 | `aa2b0f2` | Python : erreurs et tests, NumPy |
| 127 | `95301ef` | Python : dates, conseils d’erreur |
| 128 | `8bc707b` | Python : plans, historique du code ; Bibliothèque « Python » ; code non enregistré jamais remplacé |
| 129 | `71ed88c` | ATLAS Module 1B : images, tableaux, formulaires ; Bibliothèque « Web » |
| 130 | `4576371` | ATLAS Module 12 : Git ; révision Python jamais commencée sur un code non enregistré |
| 131 | `30fc97d` | Finance : trois leçons de tableur sur les tableaux (SUMIF, XLOOKUP, contrôles) |
| 132 | `14ad6bc` | Bibliothèque « Compare » et leçon « Build the Monday report » |
| 133 | `1f7e5db` | Python : module « A language model in your program », projet libre, tableur corrigé |
| 134 | `344b720` | Partir de zéro : premières lignes de Python, JavaScript, SQL et tableur, Module 0A « Your first page », prochain pas sans retour en arrière (D-122 à D-128) |
| 135 | `86049b1` | Recherche par autres noms et suite proposée à la fin de chaque module (D-129, D-130) |
| 136 | `bbb6db0` | Finance : le calcul fait est nommé, la correction mène à la suite, recherche en français (D-131, D-132) |
| 137 | `7db527c` | Missions : les chiffres des étapes à côté du texte, révisions limitées aux leçons pratiquées, recherche lisible sur téléphone (D-133, D-134) |
| 138 | `d66560a` | Passeport vide qui mène à un exercice, révisions Python proches, conseils SQL (D-134 à D-136) |
| 139 | `bb8ac89` | Liens vers un autre site en HTML, boutons nommés par leur texte (D-137) |
| 140 | `d480df9` | Milliers avec une virgule, signes changés par un téléphone (D-138, D-139) |
| 141 | `aa2d279` | Conseils du tableur et du JavaScript vérifiés sur des fautes glissées (D-140) |
| 142 | `f89f874` | Conseils Python qui nomment la faute (D-141) |
| 143 | `e4cc7d9` | Pages, SQL et Git : la faute est nommée (D-142 à D-144) |
| 144 | `7447df7` | NumPy, pandas et jeu du trimestre (D-145, D-146) |
| 145 | `8f9bec3` | Finance : corrections avec calculs, réponses arrondies, mauvais choix expliqués (D-147 à D-149) |
| 146 | `81fccac` | Un mauvais résultat indique la ligne à regarder, en Python et en JavaScript (D-150, D-151) |
| 147 | `c7ecd70` | Téléphone : tableur et tableaux Python lisibles (D-152, D-153) |
| 148 | `465970b` | Téléphone : passeport en fiches, données de page lisibles, consigne ouverte en premier (D-154 à D-156) |
| 149 | `e7848e2` | Douze exercices Python refusent une erreur que leur consigne interdit (D-157) |
| 150 | `ba6d8ab` | Listes de modules repliées sur téléphone (D-158) |
| 151 | `f389727` | Consignes longues en listes, code mis en évidence (D-159) |
| 152 | `69082ff` | Formules visibles, raisons des mauvaises réponses Python (D-160, D-161) |
| 153 | `2237772` | Python : recopier la correction d'une question compte « avec aide » (D-162) ; robustesse mesurée (D-163) |
| 154 | `93c833b` | Python : quatre activités ajoutées (D-164) ; un indice sur des questions s'efface après 7 jours |
| 155 | `68841f4` | ATLAS : un indice ne compte plus pour toujours (D-165) ; trois activités de débogage (D-166) |
| 156 | `462732b` | ATLAS modules 2B et 6 : un deuxième exercice pour quatre compétences (D-167) |
| 157 | `7822475` | ATLAS : « Practise again » propose d'abord ce qui a été réussi avec un indice (D-168) |
| 158 | `0150561` | ATLAS modules 7, 8 et 10 : quatre activités sur des gestes courants (D-169) |
| 159 | `c291c76` | Recherche : les mots de tous les jours pour le web (D-170) |
| 160 | `69fb107` | Finance : choisir soi-même la mesure (D-171) |
| 161 | `db7e951` | Téléphone : mots et montants entiers (D-172) |
| 162 | `90e1c5e` | ATLAS : télécharger sa page en vrais fichiers (D-173) |
| 163 | `1ef6fd5` | Runner : un tri qui échoue dans Chrome ne réussit plus les tests (D-174) |
| 164 | `5fde743` | Pages ATLAS : le correcteur voit body ; isolation du Runner dans la CI ; code lisible (D-175 à D-177) |
| 165 | `5a56fd9` | Finance sur tous les écrans ; cas complet sur la recherche (D-178 à D-183) |
| 166 | `b2d3438` | Python : un contrôle dit ce qu'il a vu ; mission « Did the work pay? » (D-184, D-185) |
| 167 | `0eec367` | Mots « NaN » et « undefined » expliqués ; deux seconds cas à refaire (D-186, D-187) |
| 168 | `2f9f8d8` | Trois cas de plus à refaire ; aucune bonne réponse refusée (D-188 à D-191) |
| 169 | `554a17e` | Mission sans code sur l'assistant IA ; nombres, ROUND et Git écrits autrement (D-192 à D-196) |
| 170 | `e0ea5eb` | Sommaire de la page Missions (D-197) |
| 171 | `bb90595` | Mission clients silencieux ; leçons utiles dans chaque brief (D-198, D-199) |
| 172 | `0a9fbe6` | Projets Python guidés : visibles, puis terminables (D-200, D-201) |
| 173 | `7ecc949` | Passeport vide plus court ; formules par chapitre (D-202) |
| 174 | `0e12a78` | Tableur : fonctions de texte, leçon « Clean the names in an export » (D-203) |
| 175 | `2690a60` | SQL sur les textes (D-204) ; tableur : dates et leçon « Days, weeks and months » (D-205) |
| 176 | `5c5700b` | Mission « The Monday report » (D-206) ; leçon « What a promotion costs » (D-207) |
| 177 | `7644c8c` | Leçons clic et e-mail (D-208) ; missions « The bigger basket » (D-209) et « Who made the sale? » (D-210) |
| 178 | `2e08fb6` | Projet Python du rapport du lundi (D-211) ; lien partagé et données de produit (D-212) |
| 179 | `0678197` | Liens de campagne (D-213) ; mission « The open day » (D-214) ; SQL : cohortes et dernière visite (D-215) |
| 180 | `cd53467` | Laboratoires prévus reliés au travail existant (D-216) ; mission sur les assistants IA (D-217) ; page Missions sur téléphone (D-218) |
| 181 | `6ec3ac2` | Compter les réponses d'un assistant (D-219) ; hausse de prix (D-220) ; stock (D-221) |
| 182 | `f75ff60` | Page d'arrivée et publicité (D-222 à D-224) ; enquêtes (D-225) ; moteurs de recherche (D-226) ; taille d'un marché (D-227) |
| 183 | `ade5130` | Mots qui gaspillent (D-228) ; page lente (D-229) ; investir (D-230) ; paniers abandonnés (D-231) |
| 184 | `c18cf10` | Avis en texte (D-232, D-233) ; créateurs (D-234) ; régions entières (D-235) ; intentions de recherche (D-236) ; agent (D-237) ; EBITDA (D-238) ; contrôle allégé (D-239) |
| 185 | `9001f2d` | Dit avant d'être utile : entretiens (D-240), WITH (D-241), fichiers (D-242), export français (D-243), while et isArray (D-244) |
| 186 | `b74df41` | Lexique du métier (D-245), vente aux entreprises (D-246), recherche par le sens (D-247), groupes d'essais coupés (D-251) |
| 187 | `c6a53cf` | Classes Python (D-252), mots du code (D-249), outils du projet JavaScript (D-250), exercices allégés (D-248) |
| 188 | `7b5591d` | Côté serveur (D-253), liens vers les modules (D-254), jetons, température et attention (D-255) |
| 189 | `d26ba14` | Fonctions avancées, parrainage, langues et redirections (D-256 à D-258) |
| 190 | `8ba95d4` | Trimestre, regroupement, déménagement du site, panier gardé (D-259 à D-262) |
| 191 | `9bc314e` | Exemples dans un prompt, mise en ligne, mots de passe (D-263 à D-265) |
| 192 | `17bf37c` | Monnaie, positionnement, questions rapides (D-266 à D-268) |
| 193 | `6873e31` | Sessions et CSRF, brouillon qui revient (D-269 à D-271) |
| 194 | `965f68c` | Projet serveur, cache du Runner, fichiers écrits (D-272 à D-274) |
| 195 | `11cce5c` | Adresse donnée par un client (D-275) |
| 196 | `8b8e794` | Sources des ventes, copywriting, liens entrants (D-276 à D-278) |
| 197 | `cba46be` | Alarmes, notoriété, agence et relecture (D-279 à D-282) |
| 198 | `40be472` | Du cours à un vrai ordinateur : Git, dossiers, terminal (D-283, D-284) |
| 199 | `ad7e663` | Mise en ligne d'un site, revendeurs, comparaison (D-285 à D-287) |
| 200 | `5e49d79` | Changer une base sans rien perdre, mission « place de marché », recherche réparée (D-288, D-289) |
| 201 | `86b8b20` | Page de devis, index SQL, mission « lampe qui chauffe » (D-290 à D-292) |
| 202 | `e4b5082` | Recruter, réparer une liste, Runner web qui dit ce qui manque (D-293 à D-295) |
| 203 | `9ad6387` | Écritures usuelles qui marchent ou s'expliquent, deuxième outil de décision (D-296 à D-299) |
| 204 | `efbe5b1` | Autres SQL et tableurs expliqués, Git et HTML, lire un projet React (D-300 à D-303) |
| 205 | `a972f8c` | Mots du métier reliés, enchères automatiques, lancement, essai gratuit (D-304, D-305) |
| 206 | `a844fb2` | Arbre de décision, validation croisée, petit modèle d'abord (D-306, D-307) |
| 207 | `5a935ec` | Retours, service client, images, prix, publications, le mois record (D-308 à D-314) |
| 208 | `3720e1d` | Longs chapitres en groupes, modèles qui classent (D-315, D-316) |
| 209 | `877c1ca` | Noms de couleurs et version nuit (D-317) |
| 210 | `dfa437e` | Bilan, travail qui attend, boutique locale, programmes lents (D-318, D-319) |
| 211 | `118f0d6` | E-mails invisibles, pannes, entrepôt de données, écran d'attente, mission trésorerie (D-320 à D-323) |
| 212 | `9bea4ec` | Plus de page gelée ni d'exercice muet (D-324, D-325) |
| 213 | `1420d0f` | Une issue quand un travail enregistré est illisible (D-326) |
| 214 | `86f0275` | Un appui trop rapide à l'ouverture n'abîme plus rien (D-327) |
| 215 | `23d2953` | Le Runner web comparé à un vrai navigateur (D-328) |
| 216 | `be1d3d7` | Aperçu et laboratoires web alignés sur le navigateur (D-329) |
| 217 | `e27abcd` | Tableur et Git comparés aux vrais outils, iPhone sous iOS 15 (D-330 à D-332) |
| 218 | `775b53b` | Tout le site testé dans le moteur de l'iPhone (D-333) |
| 219 | `17e85ba` | Sept jours sur iPhone, listes longues (D-334, D-335) |
| 220 | `6ee2bfc` | Conseils Python : graphiques, SciPy, habitudes d'un autre langage (D-336, D-337) |
| 221 | `ac92a32` | Conseils après une faute : JavaScript, SQL, tableur, Git, CSS (D-338 à D-342) |
| 222 | `08bfb4c` | Conseils après une faute : HTML, JavaScript, Python, premiers modules (D-343 à D-346) |
| 223 | `1a77996` | CSS sans effet, colonnes oubliées, clic perdu pendant un enregistrement (D-347 à D-349) |
| 224 | `9ccd8ce` | pièges silencieux de SQL et pandas, isolation JavaScript dans trois moteurs (D-350 à D-354) |
| 225 | `8335daf` | paquet et bibliothèques scientifiques dans le moteur de l'iPhone, champs qui n'agrandissent plus la page (D-355 à D-357) |
| 226 | `186c7b1` | rangée de signes pour les formules sur téléphone (D-358) |
| 227 | `63511cc` | toute la case du tableur réagit au doigt (D-359) |
| 228 | `0072fba` | menu sur un téléphone à l'horizontale (D-360) |
| 229 | `4b1f6df` | récapitulatif jour par jour |
| 230 | `12b7091` | derniers chiffres du rapport |
| 231 | `e74af05` | répétition à blanc du déploiement |
| 232 | `184499c` | leçons Finance relues, exemple de Fisher corrigé (D-361) |

## C. Développements

| Mission | Ce que l'apprenant y gagne | Limite |
|---|---|---|
| Hébergement d'ATLAS (D-003, D-004) | ATLAS en ligne, code isolé sur une origine distincte | Un troisième Worker à maintenir |
| Module 4 : formulaires | Lire, vérifier, expliquer une erreur, envoyer une fois | Sous-ensemble de JavaScript |
| Module 5 : listes et données | Construire la page depuis des données | Même moteur |
| Module 6 : qualité, sécurité, vitesse | Tester, refuser de mauvaises données, éviter un travail lent | Outils simulés |
| Module 7 : serveur | Attente, échecs, commande unique, réponses en retard | Ni `fetch` ni `await` écrits par l'apprenant |
| Module 8 : mesurer | Événements, consentement, entonnoir, test A/B | Règle simple, pas de test statistique |
| Cas de la livraison | Finance, Python et ATLAS Module 9 sur la même question | Conseil final non noté automatiquement |
| ATLAS Module 10 | Clavier, focus, annonces : 8 exercices, nouveau contrat de page | Aucun lecteur d’écran réel essayé |
| ATLAS Module 11 | Débogage à partir d'une plainte : 9 exercices | Aucun apprenant réel |
| ATLAS Module 12 | Git : enregistrer, comparer, annuler, branches, conflit, équipe : 10 exercices | Git simulé, comparé au vrai ; aucun apprenant réel |
| ATLAS Module 1B | Images, tableaux, formulaires et états, en HTML et CSS : 8 exercices | Les contrôles lisent le code, pas l’écran ; aucun apprenant réel |
| Bibliothèque « Python » et « Web » | Toutes les explications des leçons, avec recherche | — |
| Historique du code (D-111, D-112) | Remettre une version ; un code non enregistré n’est jamais remplacé | Aucun essai sur un vrai appareil plein |
| ATLAS Module 2B | Listes et objets pas à pas : 9 exercices | Aucun apprenant réel |
| Python, texte et motifs | 11 activités avant le nettoyeur UTM | Aucun apprenant réel |
| Python, premières statistiques | 9 activités, hasard simulé, sans bibliothèque | Aucun apprenant réel |
| Python, erreurs et tests | 8 activités, tests joués sur des versions fausses | Aucun apprenant réel |
| Python, NumPy | 9 activités, formes et axes vérifiés à la main | Aucun apprenant réel |
| Python, dates | 8 activités avant les séries temporelles ; 18 modules en 4 parties | Aucun apprenant réel |
| Projets ATLAS | Plan de construction par étapes, coché par les tests | Aucun apprenant réel |
| Module SQL | 14 activités, de `SELECT` aux fonctions de fenêtre | SQLite seulement ; aucun apprenant réel |
| Premiers pas avec pandas | 10 activités avant le nettoyage de 60 lignes | Aucun apprenant réel |
| Premiers pas avec le web | 8 activités : JSON, adresses, statuts, pages, HTML | Aucun réseau réel ; aucun apprenant réel |
| Un premier modèle à la main | 9 activités avant le module IA | Aucun apprenant réel |
| Premiers graphiques | 8 activités, dont un graphique trompeur à réparer | Aucun apprenant réel |
| ATLAS Module 0A et 1C (D-123, D-127) | Première balise, première ligne de JavaScript : 11 exercices sans rien savoir | Contrôles statiques ; aucun vrai débutant |
| Python et SQL, premières lignes (D-122, D-124) | Commencer sans avoir jamais codé | Un résultat tapé à la main passe dans les premières activités |
| Finance, leçons de tableur | Première formule, SUMIF, XLOOKUP, contrôles, textes, rapport du lundi : 6 leçons | Comparé à LibreOffice, pas à Excel |
| Bibliothèque « Compare » | La même question en tableur, SQL, Python et JavaScript | — |
| Python, modèle de langage | Coût, contexte, JSON, instructions cachées, évaluation : 13 activités | Aucun vrai modèle ; prix inventés |
| Conseils mesurés (D-140 à D-145) | Des milliers de fautes glissées dans du code juste : JavaScript, Python, HTML, CSS, SQL, Git et tableur disent mieux quoi corriger | On mesure qu'un conseil existe, pas qu'il aide un vrai débutant |
| Nombres et signes du téléphone (D-138, D-139) | « 156,800 » n'est plus noté faux ; les guillemets courbes sont expliqués | Aucun vrai clavier de téléphone essayé |
| Recherche (D-129, D-170) | Trouve par d'autres noms et dans le texte des leçons | Liste de synonymes issue de mon jugement |
| Suite après une réussite (D-113, D-130, D-132) | Plus de cul-de-sac à la fin d'un module ou d'une leçon | — |
| Run Harbor & Pine (D-016) | Un fil qui relie les trois labs | Relie des projets existants |
| Aide aux erreurs (D-025, D-030) | Une erreur dit quoi faire | Se tait quand la cause n'est pas sûre |
| Questions rapides et choix (D-047 à D-049) | On ne peut plus deviner à la longueur ou à la place | Environ 320 formulations sans relecture humaine ; 4 étapes de mission inchangées |
| ATLAS, « Download this page » (D-173) | Emporter sa page en vrais fichiers et l'ouvrir sans l'Academy | 477 scénarios rejoués dans un vrai navigateur sans Runner ; peu pratique sur téléphone |
| Finance, « From a question to a number » (D-171) | Choisir soi-même la mesure et les lignes du rapport, comme au travail | Douze questions, formulées par moi seul |
| Quatre activités ATLAS, modules 7, 8 et 10 (D-169) | Garder une réponse, mesurer sans données personnelles, deux accords séparés, menu au clavier | Textes relus par moi seul |
| Quatre activités ATLAS, modules 2B et 6 (D-167) | Places, fonctions, contrôles et liens pratiqués deux fois | Textes relus par moi seul |
| Trois activités de débogage dans ATLAS (D-166) | Choisir soi-même la méthode devant une plainte | Textes relus par moi seul |
| Quatre activités Python (D-164) | Une révision peut toujours se faire sur un autre exercice | Textes relus par moi seul, chiffres du comparatif inventés |
| Mauvaises options Python expliquées (D-161) | 405 raisons : l'apprenant sait pourquoi son choix est faux | Écrites et relues par moi seul |
| Code et formules visibles dans les textes (D-159, D-160) | Une règle par ligne, une formule par ligne | — |
| Exercices de lecture Python (D-050) | Solution lisible, questions visibles sur téléphone, réponses conservées | Aucun apprenant réel |
| Finance et marketing : 45 leçons et 16 missions de plus | Décider avec un chiffre : prix, stock, trésorerie, publicité, recrutement, panne du site… | Entreprise et chiffres inventés ; sources lues en partie dans des extraits de recherche |
| Un travail illisible a une issue (D-326) | Le télécharger, le mettre de côté, repartir | Aucun outil ne le répare |
| Téléphone (D-018, D-020, D-023, D-029) | Pages plus courtes, touches de code | Aucun téléphone réel essayé |

Chaque module : fichiers `academy/atlas/*-curriculum.mjs`, une fiche `.md` à côté, des tests unitaires et des tests navigateur.

## D. Décisions

Les 361 décisions, leurs raisons et les solutions écartées sont dans `DECISIONS.md`. À auditer en premier :

- **D-007 et D-014 :** un contrat séparé pour les formulaires, puis une version 2, plutôt que d'élargir l'ancien.
- **D-008 :** la sauvegarde garde ce que la page a fait, pas le verdict. Un résultat peut être recalculé.
- **D-015 :** du « code de la boutique » partage le programme de l'apprenant.
- **D-009, D-022, D-034 :** des tests publiés qui comptent les modules ont été mis à jour, car leur nombre a changé.

**Écart avec la stratégie initiale :** publier ATLAS avant d'écrire le Module 4, et tester le vrai paquet dans un navigateur avant publication.

## E. Anomalies

| Défaut | Cause | Correction |
|---|---|---|
| Page en direct bloquée après environ 170 frappes | Limite atteinte pendant une longue utilisation | Corrigé, testé sur 1 500 frappes |
| Page trop large sur WebKit | Intérieur d'une liste déroulante. Ma première correction était fausse | Corrigé, confirmé par la CI |
| Erreur d'un ancien import encore affichée | État non effacé | Corrigé dans l'application |
| Correcteur du Module 4 trop indulgent selon le tirage | Cas trop peu nombreux | Cas ajoutés avant publication |
| Exercice réussi qui redevenait « en cours » (D-035) | Le même code enregistré deux fois changeait de date | Corrigé, test ajouté |
| `py6.export` refusait une bonne réponse, environ 9 % du temps (D-044) | Cas aléatoire contraire à l’énoncé, en ligne depuis la publication | Version 2, contrôle multi-tirages permanent |
| Douze exercices Python acceptaient une erreur que leur consigne interdit (D-157) | Limites exactes jamais testées (`>` pour `>=`) ; mesuré avec 4 534 programmes fautifs | Un test de plus et une nouvelle version pour chacun |
| Sur téléphone, les accueils Python et ATLAS dépassaient vingt écrans (D-158) | Tous les exercices de tous les modules étaient affichés | Modules repliés sauf celui en cours : 9 733 et 8 419 px |
| Consignes Python avancées en blocs de 50 à 101 mots, code confondu avec le texte (D-159) | Règles écrites à la suite dans un même paragraphe | 37 consignes en listes, code mis en évidence, comparaison automatique avec l'original |
| Sur téléphone, des montants coupés en deux dans les tableaux de Finance (« €45,00 / 0 ») (D-171) | Une règle permettait de couper partout | Corrigé, un test le vérifie à 390 et 320 px |
| Établi JavaScript en deux colonnes étroites sur téléphone (39 000 px de haut) (D-172) | Deux bandeaux créaient une seconde colonne | Une colonne, testé à 1280, 390 et 320 px |
| Finance : « − » en fin de ligne, « €14 » à la suivante (D-172) | Le navigateur peut couper entre le signe et « € » | Le signe reste avec son montant |
| ATLAS : `sort((a, b) => a.price > b.price)` réussissait les tests, alors que Chrome ne trie pas (D-174) | Le moteur des exercices et Chrome ne lisent pas `true` de la même façon | Le Runner suit Chrome et explique l'erreur ; 40 000 listes comparées |
| ATLAS 0A et 1B : le correcteur ignorait les règles de `body` ; il refusait une couleur juste et acceptait un lien illisible sur fond sombre (D-175) | `body` était retiré de l'arbre lu | `body` compte ; correcteurs comparés à de vrais navigateurs dans la CI |
| CI : les 42 tests d'isolation du Runner ATLAS n'étaient jamais lancés (D-176) | Le dossier du Runner est hors de `academy/` | Ils bloquent maintenant chaque PR |
| Leçons, consignes, indices : du code coupé en deux ou confondu avec la phrase, dès la première leçon (D-177) | La mise en forme ne reconnaissait qu'un nom ou un appel | Elle lit une expression entière ; 3 284 textes comparés avant et après |
| Passeport Finance : 36 compétences comptées plusieurs fois (D-178) | Une ligne par chapitre au lieu d'une par compétence | Une seule ligne ; un test le vérifie |
| Une formule coupée sur téléphone se lisait comme une égalité fausse (D-178) | Le navigateur coupait n'importe où | Coupée d'abord avant « = » ; un test le vérifie |
| Deux missions Finance : la bonne réponse toujours en premier (D-179) | Cas fixes, options jamais mélangées | Nouvelles versions ; un test contrôle place et longueur |
| Menu sans aucun mot sur tablette (D-180) | Icônes seules entre 768 et 1 100 pixels | Nom sous chaque icône |
| Python : un contrôle échoué montrait la condition attendue, jamais le résultat obtenu (D-185) | 340 contrôles sans message | Condition, valeur de chaque côté et première différence ; verdicts comparés sur 2 390 programmes |
| ATLAS : « NaN » ou « undefined » affiché sans explication (D-186) | Mots du langage, inconnus d’un débutant | Une phrase dit ce que le mot signifie et où regarder |
| Une image à la mauvaise hauteur laissait des bandes vides, alors que la leçon la dit écrasée | Un dessin SVG garde ses proportions | Les dessins de la boutique se déforment comme une photo (D-188) |
| Une description correcte avec « One bottle » était refusée | « One » lu comme le chiffre 1 | Seul le chiffre écrit est comparé (D-189) |
| `rgb(27 98 87)` et `&euro;` refusés dans les leçons HTML et CSS | Écritures courantes non lues | Lues, et 28 réécritures équivalentes testées en permanence (D-190) |
| Un code de tutoriel (`DOMContentLoaded`) recevait un conseil sans rapport | Le message du moteur était affiché seul | La page dit quoi enlever (D-191) |
| Tableur : un `ROUND` au milieu d'un calcul recevait une explication fausse, ou aucune | Aucun conseil ne le cherchait | Nommé quand la formule est juste sans lui (D-192) |
| Finance : « 1.290 » pour 1290 compté faux sans un mot | Le point lu comme une décimale | La page demande de préciser, rien n'est enregistré (D-193) |
| Git simulé : `git commit -m"Texte"` et `git merge --no-ff` refusés | Écritures non prévues | Exécutées, et comparées au vrai Git (D-194) |
| Deux exercices ATLAS récents acceptaient une réponse fausse (jour 1 refusé, menu ouvert par toute touche) | Situation absente des tests | Une situation de plus pour chacun, avant leur mise en ligne (D-195) |
| Une mission ouverte depuis la page Missions ne disait pas les leçons utiles | Information écrite seulement dans la page du chapitre | Liste dans le brief, avec durée et avancement (D-199) |
| Dix projets Python guidés presque introuvables | Cachés dans une liste déroulante réglée sur « Empty project » | Liste avec but, niveau et consignes ; liens depuis les modules (D-200) |
| Un projet Python n'était jamais terminé, ni les parcours qui le contiennent | Aucun critère de fin | Code écrit, conclusion écrite et auto-évaluation complète (D-201) |
| Une bonne réponse refusée environ 2 fois sur 100 dans « 200 answers, or ten questions? » (jamais publié) | mon contrôle au hasard comptait sur un tirage probable, pas certain | contrôle refait ; puis 492 829 tirages sur les 152 exercices, sans aucun refus injuste ; chaque exercice a ses propres tirages |
| Un chapitre affiché deux fois dans les formules (jamais publié) | leçon « Stock » rangée hors de son chapitre | leçon déplacée ; vu par la CI, pas par moi |
| « 2,5 régions » attendues dans un exercice publié | un quart de dix régions, champ en nombre entier | version 3 sans ces tirages (D-235) |
| CI rouge sur la PR 184 : solution modèle « trop lente » | contrôle répété sans besoin, sous un garde-temps qui trace chaque ligne | contrôle allégé (D-239) ; aucun effet pour un apprenant |
| Conseil « autre séparateur » d’un fichier CSV jamais montré | il cherchait `DictReader` sur la ligne de l’erreur | il lit le programme (D-243) |
| Questions rapides des nouvelles leçons : la bonne réponse se devinait à sa longueur | Le garde-fou ne regardait que la moyenne de toutes les leçons | Mauvaises réponses réécrites dans 17 leçons, contrôle leçon par leçon (D-268) |
| Deux projets demandaient d'ouvrir un fichier que le navigateur ne montre pas | consignes écrites pour un ordinateur | consignes corrigées, rapport lu dans la console (D-272) |
| Un navigateur passé par QA9 aurait gardé l'ancien Runner Python | cache au même nom malgré un fichier modifié | nouveau nom et garde-fou (D-273) |
| Trois corrections nommaient une réponse par sa place alors que l'ordre est mélangé | Texte écrit d'après l'ordre du fichier | Textes repris, version 4 pour les leçons fusionnées, test qui refuse la formulation (D-280) |
| Réponses de lecture Python coupées en colonnes sur téléphone (D-284) | le nom de fichier mis en forme devenait un bloc séparé | réponse dans un seul bloc, test ajouté |
| Dix-huit mots de la recherche ne menaient plus à leur premier sujet (D-288 et avant) | deux lignes de synonymes avec le même mot : la dernière effaçait la première sans rien dire | un mot peut mener à plusieurs sujets, test ajouté |
| Un écouteur pour toute une liste refusé sans explication (présent dans QA9) | `event.target.tagName` et une quarantaine d'autres noms valaient `undefined` dans le Runner | vraie valeur pour `tagName`, message et conseil pour les autres (D-295) |
| `{ once: true }` accepté et ignoré dans l'atelier web (présent dans QA9) | le troisième argument de `addEventListener` n'était pas lu | la fonction ne part qu'une fois (D-296) |
| `input()` donnait « I/O error » sans conseil dans l'atelier Python (présent dans QA9) | conseil écrit pour le message d'un autre Python | conseil pour le message réel, essayé dans le vrai atelier (D-299) |
| Deux chapitres affichés deux fois dans la liste des formules (jamais publié) | Leçons ajoutées au mauvais endroit de la liste ; trouvé par la CI | Leçons replacées, test rapide ajouté |
| Page gelée plus de 6 s par certains textes (QA9 aussi) | Quatre expressions régulières trop lentes | Lecture simplifiée et test de durée (D-324) |
| Travail Python ou ATLAS illisible : plus rien ne s'enregistrait, sans issue (QA9 aussi) | Aucune sortie prévue, et un conseil d'export vide | Télécharger, mettre de côté, repartir (D-326) |
| Un appui pendant l'ouverture pouvait provoquer une erreur de script (D-327) | Page dessinée avant l'ouverture du travail enregistré | La page attend, puis dessine ce qui est demandé |
| Un bouton retiré par `textContent` gardait le focus ; longs numéros de commande jugés égaux au tri (jamais publié) | Deux écarts du Runner avec un vrai navigateur | Trouvés à la relecture, corrigés, testés (D-328) |
| `* { margin: 0 }` en partie sans effet dans l'aperçu (QA9 aussi) | Le style de base de l'aperçu passait avant celui de l'apprenant | Il passe après (D-329) |
| Modules JavaScript 2 et 3 : une réponse juste avec `event.target` refusée (QA9 aussi) | Un nouvel objet à chaque lecture, et un clic qui ne remontait pas | Même comportement qu'un navigateur (D-329) |
| `ROUND(8.325,2)` donnait 8,32, et `AVERAGE` comptait une cellule vide (QA9 aussi) | Nombres stockés en binaire ; cellule vide lue comme 0 | Même résultat qu'un tableur (D-330) |
| Module Git : `git diff HEAD~1 -- b.txt` refusé, `git log main..x` inconnu | Seul l'état du dossier était comparé au vrai Git | Les réponses le sont aussi (D-331) |
| Le site ne se serait plus ouvert sur un iPhone resté à iOS 15 (QA9 n'a pas ces écritures) | Des écritures trop récentes ajoutées depuis QA9 | Réécrites, avec un test qui surveille (D-332) |
| Moteur de l'iPhone : « Try again » demandait deux appuis | WebKit garde en mémoire l'échec d'un fichier | Le fichier est redemandé avant le rechargement, et toute la CI passe aussi dans WebKit (D-333) |
| iPhone et Safari : la progression s'efface après sept jours sans visite, sans avertissement (QA9 aussi) | Règle de Safari | Annoncé sur Today et Backup (D-334). Vraie solution : une progression sur serveur, à décider |
| WebKit : un long choix dans une liste élargissait la page | Le texte sortait de sa boîte | Texte coupé, test sur chaque choix (D-335) |
| Graphiques : pour `ax.ylabel(…)`, la page conseillait « clabel » (QA9 aussi) | Proposition de Python répétée sans contrôle | Conseils propres à matplotlib et SciPy (D-336) |
| Python : `items.length` ou `math.min(…)` recevaient un conseil vague ou faux (QA9 aussi) | Noms d'un autre langage, inconnus de Python | L'écriture de Python est donnée, avec le nom de la variable (D-337) |
| JavaScript : `items.count()` proposait « round », `raise Error` proposait « false » (QA9 aussi) | Le nom JavaScript le plus proche était cherché en premier | L'écriture de JavaScript est donnée ; chaque écriture proposée est jouée dans le Runner (D-338) |
| SQL : conseil général, parfois à côté, pour des fautes courantes (`COUNT DISTINCT name`, `= None`, `= MAX(price)`) (QA9 aussi) | SQLite s'arrête un mot trop tard | La forme de la requête donne la cause ; chaque correction proposée est jouée dans SQLite (D-339) |
| Tableur : `and`, `==`, `!=`, `=>`, `²` refusés sans dire quoi écrire (QA9 aussi) | Seuls les noms de fonctions étaient expliqués | L'écriture juste est donnée, et calculée dans les tests (D-340) |
| Git : `git remove` proposait `git remote`, `git undo` et `git save` restaient sans aide (QA9 aussi) | Seule l'orthographe était comparée | La commande qui fait ce travail est donnée (D-341) |
| CSS : « check the spelling » pour `text-align: middle` ou `display: center`, bien orthographiés (QA9 aussi) | Un seul conseil par défaut pour toutes les valeurs refusées | Le mot juste ou la bonne propriété est donné, et accepté par l'analyseur (D-342) |
| HTML : `<bold>` proposait `<ol>` ; un commentaire jamais fermé cachait la page sans un mot | Le nom le plus proche était cherché, même sans rapport | La vraie balise est donnée ; le commentaire ouvert est signalé avec sa ligne (D-343) |
| Modules 0 et 1 : une balise mal fermée ou inventée était signalée sans ligne ni cause | Leur lecteur de HTML, plus ancien, ne faisait que compter ce qu'il retirait | Jusqu'à trois notes, sans changer la notation (D-346) |
| CSS juste mais sans effet (`card` sans point, `align-items` sans `display: flex`) : aucune explication | Un navigateur ne signale rien non plus | La page dit pourquoi rien ne bouge, vérifié dans Chromium sur 33 exemples (D-347) |
| Un clic sur « Restore » perdu si l'enregistrement se terminait pendant l'appui | La liste était redessinée sous le doigt | Elle attend la fin du clic (D-349) |
| SQL : `LEFT JOIN` annulé par `WHERE`, division entière, colonne hors du `GROUP BY` : résultat faux sans explication | SQLite ne signale rien | Dix-huit formes expliquées après un contrôle raté, jouées dans SQLite (D-351) |
| pandas : `df[condition]["price"] = 0` ne change rien, sans explication | pandas modifie une copie | Quatre formes expliquées avec la bonne écriture (D-352) |
| iPhone : toucher un champ agrandissait toute la page | Champs écrits en moins de 16 px | 16 px au moins sur écran tactile (D-357) ; à confirmer sur un vrai iPhone |
| Tableur au doigt : toucher le bord d'une case n'insérait rien | Seul le texte de la case réagissait | Toute la case réagit (D-359) |
| Exemple du test de Fisher : une répartition impossible (x = 1) dans la liste | Relecture des leçons Finance le 27 décembre ; aussi dans QA9 | Corrigé (D-361), PR 232 |
| « undefined » affiché dans 12 exercices de lecture Python (D-050) | Page prévue pour du code, réutilisée pour des questions | Corrigé ; un test ouvre toutes les pages Python |
| Réponse négative impossible à saisir sur le clavier numérique d’iPhone (D-046) | Pas de touche moins | Touche « ± », non essayée sur un vrai iPhone |
| ATLAS : un seul indice classait un exercice « With guidance » pour toujours (D-165) | Aucune règle d'effacement | `atlas-forms-help@1` : nouveau départ et 7 jours. Une solution vue compte toujours |
| Python : recopier la correction d'une question donnait « Shown on your own » (D-162) | La correction affichée n'était pas comptée comme une aide | Nouvelle règle `python-questions@1`, sans toucher aux données |
| Bonne réponse reconnaissable sans savoir (D-047 à D-049) | Longueur dans 78 % des questions Finance, deuxième place dans 61 des 66 questions Python | Nouvelles versions, tests qui limitent le biais |
| Message Git faux : « mets des guillemets » alors qu'ils y étaient (D-144) | Un seul message pour deux fautes | Corrigé : `-m` attendu |
| Commit `a994003` poussé avec un test en échec | Ma commande masquait l'échec | Corrigé au commit suivant |

**Non corrigé :** dans l’exercice Python `py0.ctr`, le conseil parle de `print()` même quand la valeur est fausse. Une version 2 a été écrite puis retirée : deux tests publiés fixent la version 1 (D-036).

## F. Validation

- **Node :** 1 420 tests réussis le 27 décembre (après D-360), 0 échec, 0 ignoré.
- **Navigateur :** suites en CI sur Chromium, Firefox et WebKit. Chromium seul en local. Jusqu'au 27 décembre, seuls ATLAS et l'isolation Python passaient dans WebKit ; chaque fichier de test des pages y passe depuis D-333, les 37 tests d'isolation JavaScript depuis D-354, le paquet à publier depuis D-355, et les bibliothèques scientifiques depuis D-356. PR 134 : 14 contrôles verts sur 14.
- **Correcteur :** pour les modules ATLAS, des solutions correctes et des programmes faux sont essayés sur plusieurs tirages.
- **Migration et retour arrière :** QA9 → QA12 → QA9 → QA12 dans un même navigateur, avec les vraies versions du code. Aucune donnée ATLAS perdue ni modifiée à l'ouverture. Même résultat pour Python. En Finance, les données sont aussi intactes, mais QA9 cesse d'enregistrer tant qu'un exercice créé après QA9 est ouvert ; un premier essai, le 25 décembre, ne l'avait pas vu. QA9 est figée ; QA12 et les suivantes n'ont plus ce défaut (D-065).
- **Passage rejoué le 26 décembre**, avec les règles d'aide D-162 et D-165 et les exercices ajoutés : aucune donnée changée à l'ouverture, brouillons gardés. Après un retour à QA9, un exercice refait seul s'y affiche de nouveau « with help » ; QA12 redonne le bon niveau.
- **Paquet :** contrôles négatifs et simulation du site hébergé (6 tests).
- **Robustesse (D-163) :** 607 démarrages avec des données volontairement faussées et 8 183 actions au hasard : aucun plantage, aucune donnée effacée. Chromium seulement.
- **Robustesse, 27 décembre (D-324 à D-327) :** 673 progressions Finance abîmées ouvertes page par page, 25 000 actions au hasard (nouvel apprenant et progressions riches), 3,3 millions de feuilles de style hostiles, 1 186 expressions régulières contrôlées. Quatre faiblesses trouvées et corrigées, aucune donnée perdue.
- **Passage QA9 → version actuelle → QA9 → version actuelle rejoué le 27 décembre :** les trois stockages identiques à chaque ouverture.
- **Accessibilité :** axe-core sur 21 écrans, clair et sombre, sans défaut détecté. Un audit automatique ne remplace pas un lecteur d'écran.
- **Intermittences :** un échec Chromium sur PR 81 a révélé un vrai défaut (D-035). Sur PR 74, un lot annulé avant le premier test, car l'installation du système dépassait 15 minutes (incident d'infrastructure). Même incident sur PR 84, puis installation allégée (D-041).
- **NON TESTÉ :** téléphone physique, lecteur d'écran, apprenant réel, usage derrière Cloudflare Access.

## G. Publications

- **En ligne :** QA9, 24 décembre, 18:07 UTC, 43/43 contrôles externes. Un contrôle avait d'abord échoué, le temps de la propagation.
- **Prêtes, non publiées :** QA10, QA11, QA12. Seule QA12 est utile : elle contient les autres.
- **Retour arrière :** aucun effectué.
- La session n'a pas pu créer de tag (refus 403). Le refus n'a pas été contourné : Théo crée le tag et approuve.

## H. Sécurité et intégrité

- Le code de l'apprenant reste isolé, et la CSP n'a pas été assouplie.
- **Le Runner JavaScript a changé depuis QA9, à auditer avant ou juste après la publication :** contrat `atlas-js-forms@2` pour les listes (Module 5), syntaxe moderne acceptée par le sous-ensemble, contrat `atlas-js-forms-access@1` pour le clavier et le focus (Module 10, `academy/atlas/ACCESS.md`), tri et comparaison de textes comme dans Chrome (D-174), noms manquants refusés avec un conseil (D-295), clic qui remonte vers les parents et objets uniques dans les Modules 2 et 3 (D-329), `{ once: true }` et `console.table` (D-296). Temps, mémoire, pile et taille de page restent ceux de la version 1. Les tests d'isolation (37) bloquent chaque PR (D-176).
- **Le Runner Python a changé trois fois :** valeurs montrées après un contrôle raté (D-185), fichiers écrits par un projet et nouveau nom de cache (D-273, D-274), conseils pour des lignes d'ordinateur (D-299).
- Cloudflare Access n'a pas été modifié. Aucun secret lu ni écrit.
- Épingles de QA7, Personal Alpha et application mobile : non modifiées.
- Dépense supplémentaire : aucune.

## I. Revue critique

**Six points de vigilance**

1. Beaucoup de contenu écrit en quatre jours (plus de dix modules ATLAS, autant de modules Python, un cas commun), sans apprenant ni relecture humaine.
2. L'apprenant peut fausser les compteurs du code de la boutique. Le passeport est un carnet d'entraînement, pas un certificat.
3. Les trois formats de brouillon d'ATLAS se ressemblent et doivent être corrigés ensemble, comme pour D-035.
4. Les captures de téléphone viennent d'un navigateur de bureau à 390 et 320 px.
5. QA10 à QA12 préparées sans retour d'usage : un défaut visible seulement en ligne apparaîtrait tard.
6. Premier chargement : 300 fichiers et 2,3 Mo compressés, deux fois QA9 ; 2,9 s en 4G simulée (1,6 s pour QA9), 13 s en 4G lente. La deuxième visite reste courte (1,2 s). Premier chantier conseillé après la publication (D-322).

**Choix les moins certains :** refuser `fetch` et `await` aux apprenants ; la règle des 2 points du Module 8 ; le délai de 7 jours pour refaire un exercice.

**À auditer en priorité :** stockage ATLAS, contrat `atlas-js-forms@2`, code de la boutique.

## J. Efficacité

- Quota hebdomadaire, chiffres donnés par Théo : 6 % le vendredi 25 au matin, 17 % vers 14 h, 90 % le dimanche 27 vers 15 h 40.
- Temps de développement et de validation : non mesurés, donc non estimés ici.
- Temps perdu : tags refusés, suite de CI trop longue avant découpage, débordement WebKit corrigé en deux fois.

## K. Recommandations

1. Publier QA12, puis l'utiliser une heure sur téléphone avant d'ajouter du contenu.
2. Faire essayer le Module 0A et « Your first line » (Python) par une personne qui n'a jamais codé.
3. Réunir les trois formats de brouillon d'ATLAS.
4. Charger les laboratoires à la demande : le premier chargement a doublé (D-322).
5. Ensuite seulement, choisir le module suivant.
