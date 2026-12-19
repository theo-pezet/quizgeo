# Skilltrail Academy — décisions architecturales et techniques

Journal append-only des décisions structurantes. Une décision ne se réécrit pas : on en ajoute une nouvelle qui la remplace ou la précise. Les détails chronologiques restent dans `HANDOFF.md` ; les états courants dans `PROJECT_STATE.md`.

Format : `ID — date — statut — décision — justification / conséquences`.

## D-001 — 2026-12-16 — Acceptée

**Déploiement QA statique, isolé et approuvé.**

- Academy QA et le Runner Python sont deux Workers Cloudflare en assets statiques uniquement, sans code Worker, stockage ni ressource payante.
- Le Runner reste sur une origine distincte, avec CSP stricte et messages validés ; Academy QA reste derrière Cloudflare Access.
- Le déploiement ne part que d'un tag `academy-qa/*`, dans l'environnement GitHub `academy-qa` avec approbation ; aucun déploiement depuis une branche ou une PR.
- `verify-qa.py` vérifie les manifestes, les origines, les CSP et l'égalité avec la base produit auditée `8841fca`, hors corrections QA listées dans `qa-fixes.json`.

**Conséquences :** Personal Alpha n'est pas concerné ; toute correction produit ultérieure doit être arbitrée par rapport à cette base auditée. Voir `DEPLOY-QA.md`.

## D-002 — 2026-12-17 — Acceptée

**Base de la mission de consolidation.**

- La branche locale `academy/consolidation` part de `academy/checkpoint-qa` au commit `ff1983778734e5f15f47d6b1136bc64016e2fa6d`.
- Aucune fusion vers `main`, Forge, Summit, Bedrock ou QA ; aucun push, déploiement ou changement Cloudflare pendant la mission.
- Le garde-fou `verify-qa.py` reste intact : une nouvelle version produit nécessitera plus tard un nouvel arbitrage de sa base auditée.

**Conséquences :** les corrections CP-002, CP-003 et CP-005 sont développées et testées localement sur la branche dédiée, puis soumises à revue indépendante.

## D-003 — 2026-12-17 — Acceptée

**Référentiels d'évaluation immuables pour les preuves Python.**

- Les référentiels d'évaluation Python (`academy/python/referentials.mjs`) sont figés par clé `exercice@version` : correspondance entre les tests/questions attendus et les compétences qu'ils prouvent.
- Une nouvelle tentative enregistre `evaluationRef` ; une tentative historique sans ce champ est résolue par son couple `exerciseId` + `version` si un référentiel figé existe. Une référence ou une compétence inconnue n'est ni créditée ni supprimée : elle est signalée séparément dans le passeport et les revues.
- Les référentiels historiques ne sont jamais modifiés. Toute évolution des tests ou objectifs d'un exercice incrémente sa version et ajoute une nouvelle entrée ; les anciennes preuves restent interprétées avec leur entrée d'origine.
- Un manifeste versionné (`python/referentials.manifest.json`) enregistre l'empreinte SHA-256 de chaque entrée ; le test et `tools/python-referentials-manifest.mjs` détectent modification, suppression ou entrée non enregistrée. C'est un garde-fou d'intégrité contre les accidents, pas une certification cryptographique des compétences.
- Les politiques `python@1` et `python@2` restent des lectures calculées des mêmes faits ; elles ne réécrivent ni les référentiels ni les tentatives.
- Le format de sauvegarde Python reste compatible : `evaluationRef` est un champ optionnel additif ; aucune migration de masse n'est nécessaire.

**Conséquences :** les tests qui modifient les objectifs ou ajoutent des tests à un exercice ne peuvent plus changer silencieusement le sens des preuves passées. Voir `QA.md` et `python/STORAGE.md`.

## D-004 — 2026-12-17 — Acceptée

**`month_to_date` le premier jour du mois (CP-005).**

- Pour `report_periods(today)`, `month_to_date` vaut `None` lorsque `today.day == 1` : aucun jour du mois courant n'est encore terminé.
- Les autres jours, la période va du 1er du mois à la veille, bornes incluses ; les autres périodes (`week`, `previous_week`, `rolling_28`) gardent leur contrat.
- L'exercice `py5.periods` passe en version 2 ; le référentiel `py5.periods@1` reste figé et les preuves v1 restent interprétées avec lui.

**Conséquences :** plus d'intervalle inversé le 1er du mois ; une nouvelle tentative v2 est évaluée avec ses nouveaux tests (premier jour, 1er janvier, année bissextile, bornes, changement d'année).

## D-005 — 2026-12-17 — Acceptée

**Résultats statistiques indéfinis explicites (CP-002).**

- Un relative lift calculé avec un taux de contrôle nul est indéfini : `None` en Python, seul contrat de relative lift exposé aujourd'hui. Il n'est jamais présenté comme 0 ; les générateurs JavaScript existants gardent un taux de contrôle strictement positif.
- Une variance groupée nulle rend le z-test non applicable : `z` et `p` valent `None`/`null` avec une raison explicite ; le test n'est jamais présenté comme non significatif. L'écart absolu et l'intervalle de Newcombe, mathématiquement définis, restent calculés ; le test exact de Fisher reste une méthode distincte.
- En Python, les échantillons invalides (non entiers, effectifs négatifs ou nuls, conversions hors bornes, valeurs non finies) lèvent `ValueError`.
- En JavaScript, les appelants de `twoPropZTest` vérifient explicitement `pValue !== null` avant toute comparaison numérique ; les générateurs Finance existants, à taux de contrôle strictement positif, restent inchangés.

**Conséquences :** `py4.ab-test` passe en version 2 avec un nouveau référentiel ; le modèle et les tests du projet 3 suivent le même contrat ; les résultats ordinaires restent inchangés aux tolérances prévues.

## D-006 — 2026-12-17 — Acceptée

**Sauvegarde globale Academy par enveloppe et adaptateurs (DR-001).**

- Le format global est `skilltrail.academy.global-backup` version 1, distinct de `skilltrail.academy.backup` (Finance) et `skilltrail.python.backup` (Python). Il contient une section Finance native, une section Python native et une section de préférences prises en charge (`theme`, `pythonEditor`), avec inventaire de métadonnées et limites de taille explicites.
- Les moteurs localStorage Finance et IndexedDB Python ne sont pas fusionnés : des adaptateurs les exposent (export, aperçu, fusion) et l'interface centrale **Backup** orchestre le tout. Les sauvegardes natives restent disponibles comme fonctions avancées.
- L'export global attend la confirmation des écritures Python en cours et n'annonce un succès complet que si toutes les sections ont été produites ; l'import valide et montre un aperçu avant toute écriture, fusionne sans écrasement silencieux (conflits conservés côté courant) et ajoute uniquement les préférences absentes.
- Les formats natifs et les anciens exports Finance/Python restent utilisables ; le libellé historique trompeur de la sauvegarde Finance est corrigé et la préférence de thème est réellement incluse dans son export.

**Conséquences :** l'utilisateur dispose d'une opération unique d'export/import global ; les formats et limites sont documentés dans `BACKUP.md`.

## D-007 — 2026-12-17 — Acceptée

**Contrat de récupération non atomique mais contrôlé (DR-001, CP-008).**

- Finance (localStorage) et Python (IndexedDB) ne peuvent pas partager une transaction atomique. Aucune atomicité commune n'est promise : l'import applique les sections séquentiellement et chaque section reste idempotente.
- Un petit journal localStorage (`skilltrail.academy.global-import.journal`), sans copie de données, est écrit et vérifié avant toute modification, puis mis à jour par section (`pending`/`running`/`done`/`failed`). S'il ne peut pas être écrit, l'import est refusé sans changement.
- En cas d'échec partiel ou de fermeture de page, les sections déjà réussies restent acquises, l'échec est signalé sans fausse confirmation, et l'utilisateur peut réimporter le même fichier pour terminer ; les doublons sont ignorés et les données existantes conservées. Un onglet en lecture seule ne propose pas de confirmation.
- En cas d'échec d'écriture d'une section, la sauvegarde persistée existante est préservée et l'état en mémoire de la section est restauré (Finance et Python).

**Conséquences :** reprise contrôlée sans transaction distribuée ni copies volumineuses ; limites documentées dans `BACKUP.md` et couvertes par les tests unitaires/navigateur.

## D-008 — 2026-12-17 — Acceptée

**Journal de reprise lié à l'identité du fichier sélectionné (DR-003).**

- Le journal contient le SHA-256 du contenu texte du fichier de sauvegarde sélectionné (`backupSha256`). Cette empreinte sert uniquement à reconnaître le même fichier pendant une reprise ; ce n'est ni une signature ni une garantie d'authenticité.
- Un fichier différent (empreinte différente) ne peut pas remplacer le journal existant : aucun adaptateur n'est exécuté, rien n'est importé, le journal est conservé et un message explicite est affiché.
- Un journal antérieur sans empreinte reste lisible et affiché, mais n'est jamais associé automatiquement à un fichier ; il exige la même action explicite.
- L'action explicite **Abandon recovery notice (imported data is kept)** efface uniquement le journal ; les données déjà importées restent intactes et aucune donnée n'est supprimée. Un nouveau fichier peut ensuite démarrer sa propre opération.
- La fermeture réelle d'une page en cours d'import (testée par pause contrôlée puis fermeture au milieu de la section Python) laisse le journal et les données de la section déjà terminée ; la reprise avec le même fichier termine les sections manquantes sans doublon.

**Conséquences :** aucun journal de récupération n'est écrasé silencieusement par un autre fichier ; la compatibilité avec les journaux antérieurs est préservée.

## D-009 — 2026-12-17 — Acceptée

**Contrat commun des laboratoires par registre et composition (CP-011, CP-012).**

- Un laboratoire est un descripteur JavaScript léger validé par `defineLab` puis enregistré dans `createLabRegistry` (`academy/labs.mjs`) : identifiant stable, métadonnées, statut, contenu/version/modules/activités/compétences, navigation, rendu et contributions optionnelles (passeport, révisions, libellés de session, progression, adaptateur de sauvegarde). Pas de framework de plugins, pas de chargement distant, pas de modèle interne imposé.
- Le registre résout les pages, actions, événements, formulaires, sections de passeport et bannières de révision ; le shell ne contient plus de conditions spécifiques à Python ni de table locale des laboratoires. Finance et Python sont intégrés par `labs-finance.mjs` et `labs-python.mjs`, avec leurs moteurs et politiques séparés.
- Les primitives d'interface partagées sont extraites dans `academy/ui-kit.mjs` ; le workspace CAC historique de Finance reste un port shell temporaire (`renderWorkspace`) et les panneaux de sauvegarde natifs Finance restent dans le shell, sans bloquer l'ajout d'un laboratoire par simple enregistrement.
- Les entrées planifiées restent des métadonnées sans contenu ; la fixture `atlas-fixture` de `labs.test.mjs` démontre l'ajout d'un troisième laboratoire sans modification du noyau et n'est jamais publiée dans l'interface.

**Conséquences :** intégration progressive sans réécriture complète ; voir `LABS.md` et `labs.test.mjs`.

## D-010 — 2026-12-17 — Acceptée

**Stratégie de stockage et de sauvegarde des laboratoires (CP-013).**

- Les moteurs restent séparés : Finance en `localStorage` (v3 + lecture v1/v2), Python en IndexedDB (format 2 + legacy conservé), préférences globales séparées ; aucune fusion, aucun stockage distant, aucune synchronisation réseau.
- Chaque laboratoire disponible déclare un descripteur `backup` non destructif validé par `validateBackupAdapter` (section stable, format natif, versions, moteur, capacités), exposé par `registry.backupAdapters()`. Finance déclare `skilltrail.academy.backup` v1/localStorage ; Python déclare `skilltrail.python.backup` v1-v2/IndexedDB.
- Le format global v1 (`skilltrail.academy.global-backup`, sections Finance/Python/Préférences, journal lié au SHA-256, fusion idempotente et reprise) reste strictement inchangé. Un futur laboratoire avec données utilisera sa sauvegarde native puis, après décision explicite, un format global v2 additif conservant les sections v1 à l'identique et généralisant le journal séquentiel aux sections enregistrées, sans transaction atomique inter-moteurs.
- Les formats historiques, règles de fusion, référentiels d'évaluation et mécanismes de récupération restent préservés.

**Conséquences :** extension non destructive immédiate limitée au contrat/registre ; évolution v2 différée tant qu'aucun nouveau laboratoire avec données n'est approuvé. Voir `LABS.md` §6.

## D-011 — 2026-12-17 — Acceptée

**Libellés des activités restaurées (UX-001) et étude de version applicative (UX-003).**

- UX-001 : les libellés de session repris sont fournis par le laboratoire propriétaire (`describeSessionSlot`). Finance distingue `Training`, `Deep work`, les activités de leçon (`ex:<lesson>/<item>` → titre de la leçon et de l'élément) et les revues (`rv:...`) ; le message de restauration globale n'affiche plus plusieurs fois « Deep work » pour des activités différentes, sans changer les données restaurées.
- UX-003 : l'identification de la version réellement chargée n'est pas implémentée dans cette mission ; une proposition distincte (`UX-003-VERSION-PROPOSAL.md`) recommande un fichier `version.json` généré au packaging à partir de `release.json` et affiché avec repli local honnête, sans secret. Toute modification de packaging/workflow reste soumise à autorisation.
- UX-002 et UX-004 sont enregistrées dans `QA.md` sans refonte graphique.

**Conséquences :** UX-001 corrigé et testé (unitaire + navigateur) ; UX-003 en attente d'arbitrage packaging ; UX-002/UX-004 ouvertes.

## D-012 — 2026-12-18 — Acceptée

**Revendications de registre sans collision silencieuse (LOT 2).**

- `createLabRegistry` refuse à la construction deux laboratoires disponibles qui déclarent la même `backup.section`.
- La résolution échoue désormais explicitement si plusieurs laboratoires disponibles revendiquent la même page (`matchesPage`), la même action (`ownsAction`) ou le même formulaire (`handlesSubmit`). L'ordre d'enregistrement reste un ordre d'affichage et n'arbitre jamais un conflit ; un seul propriétaire est renvoyé, sinon une erreur nomme les laboratoires en conflit.
- Conventions documentées dans `LABS.md` §3.1 : pages/actions préfixées par l'`id` pour les nouveaux laboratoires, espaces historiques Finance/Python réservés, `backup.section` unique (par défaut l'`id`), format natif préfixé par le laboratoire, formulaires reconnus uniquement par leur propriétaire. Aucune abstraction de plugins ni changement de format de sauvegarde.

**Conséquences :** un troisième laboratoire ne peut plus masquer silencieusement une route, une action, un formulaire ou une sauvegarde existants ; les tests `labs.test.mjs` couvrent les collisions et le câblage existant reste inchangé.

## D-013 — 2026-12-18 — Acceptée

**Données HTML inertes et pédagogie web/API simulée (FORGE 6).**

- Les fichiers `.html` sont autorisés comme données texte dans les projets, l'import/export ZIP, les fichiers de données chargés à la demande et les contrôles de fichiers du Runner (même plafond que `.csv/.json/.txt`). Ils ne sont jamais servis comme pages, rendus dans l'interface ou exécutés ; le Runner continue de n'exécuter que `.py` et les CSP/origines restent inchangées.
- Toute la pédagogie HTTP/API de Module 6 et des Projets 5–6 utilise des réponses simulées, des fixtures locales ou des transports injectés : aucun appel réseau réel, aucune clé réelle, aucun crawl de site réel. Les jetons sont lus dans l'environnement ou remplacés par un jeton de démonstration local explicitement factice et jamais journalisé.
- SQLite est utilisé via la bibliothèque standard (`sqlite3`) sans nouveau wheel : disponibilité vérifiée dans Pyodide 314.0.8 (SQLite 3.39.0, clés étrangères, CHECK et upserts en mémoire).

**Conséquences :** Projet 5 combine HTML local et export crawl explicite (les statuts/redirections/erreurs réseau ne sont jamais déduits du HTML) ; Projet 6 s'exécute sur un fixture scripté déterministe avec chargement idempotent, exports reproductibles et journal sans secret. Aucun déploiement, changement Cloudflare/mobile/workflow ni dépendance payante.

## D-014 — 2026-12-18 — Acceptée

**Module 6, Projets 5–6, compétences et référentiels append-only (FORGE 6).**

- Module 6 « Web & Data Engineering » ajoute 15 activités (`py6.*`, 13 exercices codés et 2 ensembles de questions) couvrant URLs/encodage/déduplication/liens, HTML sauvegardé et audit SEO technique observable, HTTP/API simulé (statuts, JSON, pagination, erreurs, timeouts, limites de débit, retries bornés, Retry-After, validation, clés), SQLite (schéma, contraintes, SELECT/WHERE/ORDER BY/GROUP BY/JOIN/NULL, requêtes paramétrées), et data engineering (extraction, validation, normalisation, déduplication, valeurs manquantes, chargement idempotent, exports CSV/JSON déterministes, journal).
- Deux concepts Academy-extension (`seo-technical-audit`, `data-engineering-pipelines`) et 12 compétences (`*.write`/`.interpret`) sont ajoutés ; chaque nouvelle compétence est pratiquée par au moins deux activités pour les revues. Les liens de concepts des Projets 5–6 dans la carte sont alignés sur leurs implémentations ; la carte marque les Projets 5–6 `available` via leurs activités contributrices, sans modifier les statuts historiques des Projets 2–4.
- Seize entrées de référentiels sont ajoutées à `referentials.mjs` et au manifeste SHA-256 append-only (75 → 91 entrées) sans modifier aucune entrée historique : les quinze `py6.*@1` plus `py6.load-sqlite@2`, ajouté par le protocole append-only pour mapper `test_idempotent_rerun_and_update` à `data-engineering-pipelines.interpret` (l'entrée `@1` reste figée). Les modèles et fichiers starters/réponses fausses sont vérifiés en Python réel ; les templates incomplets échouent à leurs propres tests dans le Runner et passent avec les fichiers modèles.
- Aucune réécriture d'historique, aucun changement de format de stockage/sauvegarde (IndexedDB v2 et sauvegardes Python/globale inchangées), aucune fusion de PR, aucun déploiement.

**Conséquences :** FORGE 6 est livré sur `academy/forge-6` avec PR brouillon vers `academy/core` ; Module 7, Projet 7 et ATLAS restent hors périmètre et ne sont pas commencés.

## D-015 — 2026-12-18 — Acceptée

**Disponibilité des projets dérivée des templates implémentés, pas seulement des étapes (correction FORGE 7).**

- La carte `curriculum/python.json` marquait les Projets 2–4 `proposed` alors que leurs templates multi-fichiers existaient : `curriculum.test.mjs` déduisait `available` uniquement des activités portant un champ `project` (étapes du Projet 1), ce qui ne représentait pas les projets livrés sous forme de templates.
- Source unique ajoutée : `academy/python/content/projects.mjs` exporte `PROJECT_TEMPLATES`, `PROJECT_ID_BY_TEMPLATE` (template id → project id de la carte) et `AVAILABLE_PROJECT_IDS`. `python/ui.mjs` construit ses templates depuis ce registre ; `academy/tools/python-activities.mjs` publie `availableProjects` dans `curriculum/python-activities.json` ; `curriculum.test.mjs` vérifie la disponibilité par l'union des étapes du Projet 1 (`py1.utm-*`) et de `availableProjects`.
- `build_python_map.py` déclare disponibles les sept projets effectivement livrés (Projet 1 par étapes, Projets 2–7 par templates). Aucune tentative, preuve, aide, référence d'évaluation, sauvegarde ou historique de projet n'est modifiée ; la correction est limitée à l'affichage/carte et à sa source.

**Conséquences :** la carte et la page Projects reflètent les projets réellement disponibles ; `forge7.test.mjs` et `curriculum.test.mjs` couvrent la non-régression ; les preuves historiques restent intactes.

## D-016 — 2026-12-18 — Acceptée

**Module 7 et Projet 7 : NumPy + bibliothèque standard uniquement, données synthétiques locales et évaluation sans fuite.**

- Module 7 « Towards AI Engineering » (15 activités) et Projet 7 « Churn Model from Scratch » n'ajoutent aucun package : NumPy (déjà vérifié pour les modules 3–5) et la bibliothèque standard suffisent ; aucun PyTorch, TensorFlow, scikit-learn, pandas, matplotlib, backend, réseau ou service externe. Aucun laboratoire NEURAL/AI Engineering n'est créé ou activé.
- Le dataset `datasets/churn/churn-2026.csv` est synthétique et reproductible (`tools/make-churn-dataset.py`, seed 7101, 1 000 clients, 7 variables, 277 résiliations = 27,7 %, aucune donnée réelle) ; les paramètres du générateur sont explicitement documentés comme non causaux.
- Règles imposées et testées : split train/validation/test avant toute transformation apprise ; scaler (moyenne/écart-type de population, colonne constante → échelle 1) ajusté sur le train uniquement ; baseline majoritaire apprise sur le train ; métriques de confusion avec précision/rappel/F1 `None` si dénominateur nul et F1 harmonique ; seuil choisi sur la validation par coût explicite (`fn_cost` FN + `fp_cost` FP, égalité → seuil le plus haut) puis gelé pour une évaluation test unique ; early stopping sur perte de validation uniquement. Les tests vérifient qu'inverser les étiquettes de test ne change ni scaler, ni poids, ni baseline, ni seuil, ni métriques de validation.

**Conséquences :** le pont vers l'AI Engineering reste honnête, local et 0 € ; aucune conclusion causale n'est présentée ; le Projet 7 est exportable et exécutable localement avec `numpy` et `pytest` uniquement.

## D-017 — 2026-12-18 — Acceptée

**Intégration Module 7/Projet 7 : compétences, référentiels append-only, preuves et sauvegardes inchangées.**

- Six compétences ajoutées : `numpy-arrays.write/interpret`, `logistic-regression-from-scratch.write/interpret`, `honest-model-evaluation.write/interpret` ; chacune est pratiquée dans au moins deux activités distinctes (vérifié par test) pour les revues de rétention. Deux concepts Academy-extension (`logistic-regression-from-scratch`, `honest-model-evaluation`) sont ajoutés à la carte ; `numpy-arrays` reste le concept mobile existant.
- Quinze référentiels `py7.*@1` sont ajoutés à `referentials.mjs` et au manifeste SHA-256 append-only (91 → 106 entrées), sans modifier aucune entrée historique. La politique `python@2` est conservée : voir une solution ne produit jamais de preuve autonome ; `forge7.test.mjs` vérifie qu'une tentative `py7.logistic-train` après solution reste `with-help` et que la sauvegarde native, la fusion idempotente et l'historique de projet restaurent exactement les faits et fichiers.
- Aucun changement de format de sauvegarde (IndexedDB v2, sauvegardes natives Python v1/v2 et globale v1 inchangés), aucune migration destructive, aucun workflow/Cloudflare/mobile modifié, aucun merge/tag/déploiement.

**Conséquences :** FORGE 7 est livré sur `academy/forge-7` avec PR brouillon vers `academy/forge-6` ; ATLAS/NEURAL et QA5 restent hors périmètre de cette mission.

## D-018 — 2026-12-18 — Acceptée

**Consolidation QA5, identification de version UX-003 et cache Service Worker du Runner.**

- QA5 est une consolidation de CORE 01, FORGE 6 et FORGE 7 au-dessus de `academy/checkpoint-qa` (`academy/qa5-candidate`), sans nouveau développement fonctionnel hors défauts reproductibles confirmés et UX-003 autorisé. Le produit P5 final est épinglé par la branche distincte `academy/qa5-packaging` ; les corrections QA restent portées par `qa-fixes.json` vide, et le différentiel produit est revérifié indépendamment.
- UX-003 est implémenté : l'application charge de façon optionnelle un petit `version.json` de même origine (`cache: "no-store"`) et affiche dans le pied de page la version packagée avec SHA abrégés et SHA complets dans le titre, ou un repli explicite `Version locale non packagée` / `Version non vérifiée` sans inventer de SHA. Le fichier source contient seulement un marqueur local ; le build QA5 génère les métadonnées depuis `release.json` et `verify-qa.py` vérifie leur correspondance exacte, leur présence et leur inclusion au manifeste. Aucun secret, appel externe, télémétrie, workflow ou ressource payante.
- **Défaut QA4→QA5 confirmé et corrigé :** en réutilisant un profil QA4, le Service Worker du Runner servait encore l'ancien `runner.mjs` en cache, qui rejetait les fichiers projet `.html` inertes ajoutés par FORGE 6. La version de cache de `sw.js` passe à `v3` pour installer le Runner QA5 et supprimer l'ancien cache ; un premier chargement juste après le déploiement peut encore utiliser l'ancienne réponse avant l'activation du nouveau Service Worker, puis un rechargement charge la version QA5 (limite consignée dans le rapport de porte QA5).
- La migration QA4→QA5 est vérifiée dans des profils persistants isolés et synthétiques sur les mêmes origines locales : données Finance/Python, projets, révisions, preuves et référentiels conservés à l'identique ; exports QA4 natifs et globaux importables dans QA5 vierge, double import idempotent, conflits conservés, échecs de stockage injectés et reprise par journal ; le rollback du code vers QA4 ne restaure pas automatiquement les données. Les tests répétés CP-014 et démarrage à chaud, ainsi que les vérifications CP-004/CP-010, sont documentés sans modification arbitraire de tolérance.

**Conséquences :** QA5 est livrée en brouillons de PR sans fusion, tag ni déploiement ; UX-002, UX-004 et CP-006 restent ouverts ; toute modification de workflow ou de packaging hors branche QA5 dédiée reste soumise à une autorisation distincte.

## D-019 — 2026-12-18 — Acceptée (constat de publication)

**QA6 publiée et opérationnelle avec réserves.**

- La source QA6 `e96fda55d79c4b41de68b8067cc2713c630588b5` (`academy/checkpoint-qa`), produit P6 `855d41b5b82263d1eaf2f795fadee6c4d7813ae5`, a été déployée par le tag `academy-qa/deploy-2026-12-18-qa6` et le workflow `50357671098` (Workers Academy `244e5cef-65a7-484d-bd05-8a216ea74180`, Runner `6eb92213-2377-41be-8101-d3fb30f1a52e`), avec 21 contrôles externes réussis.
- La recette Chrome indépendante de la direction technique confirme le démarrage Python en 2,1 s, le CTR à 2,72 %, la lecture de fichiers HTML dans un projet SEO, la persistance après rechargement, l'isolation des écritures entre onglets et la conservation des preuves historiques examinées.
- Réserves conservées : le scénario de l'ancien Runner en cache n'a pas été reproduit sur QA6 hébergée ; Firefox, Safari et les appareils mobiles physiques n'ont pas été retestés sur cette version hébergée ; CP-006, CP-014, UX-002 et UX-004 restent à surveiller selon leurs statuts documentés.

**Conséquences :** les conclusions historiques QA4/QA5 et les décisions D-001 à D-018 restent inchangées ; `PROJECT_STATE.md`, `DEPLOY-QA.md`, `QA.md` et `HANDOFF.md` consignent la publication et ses réserves.

## D-020 — 2026-12-18 — Acceptée pour la mission ATLAS FOUNDATION 01 (activation publique bloquée)

**Fondations ATLAS : intégration par le registre, rendu HTML/CSS en iframe sandboxée, état en mémoire uniquement, contrat de sauvegarde proposé non activé.**

- ATLAS est enregistré comme troisième laboratoire disponible via `academy/labs-atlas.mjs` et `academy/atlas/*`, sans branche ATLAS dans le shell et sans modifier les moteurs Finance/Python ; l'entrée planifiée `web-development` est remplacée par ATLAS à ce stade de prototype.
- Le Module 0 (HTML/CSS) est pratiqué dans un éditeur textarea clavier avec contrôles déterministes de structure/accessibilité/box model, indices progressifs et politique d'aide proposée `atlas@1` distinguant réussite indépendante et réussite avec aide ; aucune note de beauté visuelle.
- Tout code apprenant est non fiable : parseurs/sanitizers allowlistés HTML/CSS, sérialisation échappée, iframe `sandbox=""` + `srcdoc` avec CSP interne stricte, limites de ressources ; aucun JavaScript apprenant, réseau, stockage, cookie, formulaire actif, navigation externe, popup ni téléchargement ; le Runner Python n'est pas utilisé. Les CSP Academy, origines et protections Cloudflare/Access restent inchangées.
- L'état du prototype reste en mémoire de l'onglet uniquement ; aucun adaptateur `backup` n'est déclaré, le format global v1 reste inchangé et ATLAS ne participe pas au Backup. Le schéma natif proposé `skilltrail.atlas` v1 / `skilltrail.atlas.backup` v1, les identifiants de preuve, la fusion additive avec conflits conservés côté courant et l'extension globale v2 additive sont documentés et testés en fonctions pures (`academy/atlas/contract.mjs`) mais non branchés. L'activation publique d'ATLAS reste bloquée jusqu'à approbation et test du contrat de récupération.

**Conséquences :** documentation `ATLAS-ARCHITECTURE.md`, `ATLAS-CURRICULUM.md`, `ATLAS-SECURITY.md`, `ATLAS-FOUNDATION-01-REPORT.md` ; carte `curriculum/atlas.json` + instantané `curriculum/inventory/mobile-web.json` ; décisions d'arbitrage listées dans `ATLAS-ARCHITECTURE.md` §8 (moteur natif, global v2, sandbox JavaScript futur, médias/formulaires, éditeur, revue pédagogique). Aucun merge, tag, déploiement, changement mobile/workflow/Cloudflare/packaging, aucune dépense ni donnée personnelle.

## D-021 — 2026-12-18 — Acceptée pour la mission ATLAS FOUNDATION REVIEW 01 (activation publique toujours bloquée)

**Revue 01 : moteur pédagogique fiable, contrat de preuves durci, ATLAS désactivé par défaut avec opt-in local explicite.**

- Les défauts P0 reproduits avant correction (document sans `<body>`, valeurs CSS invalides, contradiction `display: none`, `<script>` dans `<head>` non signalé) sont corrigés sans reconstruire ATLAS : squelette HTML réel et `<body>` visible, validation CSS par propriété, moteur statique de sélecteurs/cascade (spécificité de tout le sélecteur, ordre source, shorthands/longhands, correspondance sélecteur ↔ éléments, contradictions effectives), audit de tout le contenu non rendu (toutes têtes `<head>`, têtes dupliquées/imbriquées, racine/frères). Le moteur reste un sous-ensemble statique honnête (pas d'héritage/layout/polices réelles ni HTML5 complet) ; les alternatives valides du sous-ensemble sont acceptées, les starters incomplets/fausses réponses/valeurs invalides/contournements refusés.
- Le contrat de preuves (`atlas/contract.mjs`, fonctions pures non branchées) valide les dates ISO réelles, la cohérence activité/version/`evaluationRef`, les résultats individuels de contrôles non vides/complets/cohérents avec `passed`, les événements d'aide (activité/version/chronologie/bornes), les doublons et orphelins ; les référentiels `atlas:<activityId>@<version>` sont **figés statiquement et append-only** (toute évolution exige une nouvelle version + entrée ajoutée, test de cohérence) ; les références historiques inconnues restent préservées à l'import/fusion sans jamais créditer de compétence ; le JSON local n'est pas présenté comme infalsifiable. Aucun stockage navigateur, aucun adaptateur `backup` actif, format global v1 inchangé, extension globale v2 toujours non implémentée.
- **Porte d'activation locale explicite (précise D-020) :** ATLAS n'est plus enregistré par défaut. Il reste désactivé sur toute origine non-loopback et en mode normal/hébergé (même avec `?atlas=1`) ; `Web Development` reste alors planifié et aucune page/action/preuve/passeport ATLAS n'est accessible. Le prototype n'est activé que par un développement local explicite (`?atlas=1` sur `localhost`/`127.0.0.1`/`::1` en `http(s)` via `atlas/activation.mjs`), auquel cas seulement il remplace l'entrée planifiée `web-development`. Ce mécanisme est un garde-fou produit, **pas une authentification ni une frontière de sécurité**.
- Aucun JavaScript apprenant, aucune ressource externe, aucun service payant, aucune nouvelle dépendance ; iframe `sandbox=""` + `srcdoc` + sanitizer allowlisté + CSP interne stricte et CSP parente inchangées ; limites de ressources et tests de contournement conservés ; Runner Python non utilisé et isolation inchangée.

**Conséquences :** mise à jour de `ATLAS-ARCHITECTURE.md`, `ATLAS-CURRICULUM.md`, `ATLAS-SECURITY.md`, `PROJECT_STATE.md`, `QA.md`, `HANDOFF.md`, `LABS.md`, `BACKUP.md` ; livrables `ATLAS-FOUNDATION-REVIEW-01-REPORT.md`, `ATLAS-FOUNDATION-REVIEW-01-NEGATIVE-TESTS.md`, `ATLAS-FOUNDATION-REVIEW-01.patch` + SHA-256. Les tests existants ne sont ni supprimés ni affaiblis ; le timeout transitoire `#nav button` sous charge de l'hôte est consigné et le test isolé passe. Push de `academy/atlas-foundation` et PR brouillon vers `academy/checkpoint-qa` autorisés après validation locale ; aucun merge, tag, déploiement, changement Cloudflare/Access/Workers/mobile/workflow/packaging, aucune dépense ni donnée personnelle.

## D-022 — 2026-12-19 — Acceptée pour la mission ATLAS FOUNDATION FINAL GATE 01 (activation publique toujours bloquée)

**Final gate 01 : cohérence correcteur ↔ aperçu, sous-ensemble CSS explicite et ressources bornées ; course de chargement de test corrigée.**

- Les défauts B1–B4 reproduits avant correction (`final-gate01.test.mjs`, 4 fail / 0 pass) sont corrigés sans reconstruire ATLAS ni transformer le moteur en navigateur : ordre source des déclarations par règle conservé et sérialisé (propriétés répétées : la dernière gagne à sa position réelle ; cascade avec ordre global règle × déclaration ; shorthands/longhands padding/margin/bordure), contrôle d'invisibilité par héritage limité aux propriétés de visibilité `font-size`/`color` (zéro ou couleur entièrement transparente masquant du texte attendu refusé), `isFullyTransparentColor` couvrant `transparent`, hex 4/8 à alpha nul et `rgb/rgba/hsl/hsla` alpha `0`/`0%` (les syntaxes hors sous-ensemble restent refusées), et représentation partagée des attributs allowlistés `<html>`/`<body>` entre évaluation et `srcdoc` échappé (les attributs dangereux/non supportés restent comptés et refusés par `safe-content`). Les alternatives valides (propriétés répétées, longhand avant shorthand, alpha > 0, `body.design`, classes multiples, `html.root`) passent.
- Le cache de compilation des sélecteurs est un LRU borné à 256 entrées (`ATLAS_SELECTOR_CACHE_LIMIT`, test de borne sur évaluations répétées), en plus des limites par évaluation existantes.
- **LOT A :** l'échec CI `test_atlas_preview_reflects_solution_css_in_sandbox[chromium]` est une course de chargement du test (évaluation de `getComputedStyle(document.querySelector('.card'))` avant le parse du nouveau document `about:srcdoc` ; reproduction 24/40 documents vides/`loading`, 0/40 avec attente déterministe de l'élément rendu), pas un défaut de rendu. Les tests navigateur attendent un élément réel du document rendu (`preview_frame`) sans augmenter de délai ni affaiblir d'assertion ; les tests négatifs et les 12 tests ATLAS × 3 moteurs restent exécutés.
- Aucun JavaScript apprenant, aucune ressource externe, aucun service payant, aucune nouvelle dépendance ; iframe `sandbox=""` + `srcdoc`, sanitizer allowlisté, CSP interne stricte et CSP parente inchangées ; Runner Python non utilisé ; aucun stockage ATLAS, aucun changement des sauvegardes globales/Finance/Python, ATLAS toujours désactivé hors développement local explicite (`?atlas=1` loopback).

**Conséquences :** mise à jour de `ATLAS-ARCHITECTURE.md` (§4, §10), `ATLAS-CURRICULUM.md`, `ATLAS-SECURITY.md`, `PROJECT_STATE.md`, `QA.md`, `HANDOFF.md`, `DECISIONS.md` ; livrables `ATLAS-FOUNDATION-FINAL-GATE-01-REPORT.md`, `ATLAS-FOUNDATION-FINAL-GATE-01.patch` + SHA-256. Push des correctifs sur la PR brouillon #52 vers `academy/checkpoint-qa` autorisé ; verdict READY FOR INDEPENDENT ACCEPTANCE uniquement si les workflows obligatoires réussissent sur le SHA final exact. Aucun merge, tag, déploiement, changement Cloudflare/Access/Workers/mobile/workflow/packaging, aucune dépense ni donnée personnelle.

## D-023 — 2026-12-19 — Acceptée pour la mission ATLAS PERSISTENCE 01 (activation publique toujours bloquée)

**Persistance ATLAS locale : IndexedDB dédié `skilltrail-atlas`, contrat `skilltrail.atlas` v1 / `skilltrail.atlas.backup` v1, écritures fiables et sauvegarde native ; Backup global v1 inchangé.**

- **Stockage :** ATLAS persiste son travail dans une base IndexedDB dédiée et namespacée `skilltrail-atlas` (version 1, magasin `kv`, clés `state` `{text, rev}` et `meta`), jamais dans Finance, Python ou une clé localStorage. Le document `skilltrail.atlas` v1 conserve brouillons HTML/CSS, historique de révisions (`autosave` regroupé < 120 s, `check`, `import`, `manual`, `restore`, `start`, plafond 40 par élément), tentatives et résultats individuels avec `evaluationRef`, événements d'aide, politique `atlas@1` et le projet `atlas.company-page` via les mêmes collections ; la progression est calculée à partir des faits. Limites explicites : 40 révisions/élément, 5 000 tentatives/aides, 100 brouillons, 4 000 000 octets UTF-8 d'état, 5 000 000 octets UTF-8 de sauvegarde indentée canonique (mesure en octets réels précisée par D-024). Migrations futures via `migrateAtlasStateDocument` et version de base dédiée ; une version plus récente ou des données illisibles sont refusées et laissées intactes. Le stockage local n'est ni permanent, ni synchronisé, ni infalsifiable.
- **Fiabilité des écritures :** file sérialisée, transaction unique état+méta, contrôle de `rev` contre les conflits d'onglets, confirmation `Saved on this device.` uniquement après `oncomplete`, messages clairs quota/interruption/conflit/indisponible, brouillons conservés à l'écran et en `sessionStorage` en cas d'échec et exportables, verrou d'onglet partagé du shell, onglet lecture seule sans écriture, reprise explicite `Resume saving here` restaurant le brouillon comme révision `import`, repli mémoire read-only si IndexedDB est indisponible ou l'état illisible/plus récent (aucun écrasement). Les principes Finance/Python sont repris dans un moteur ATLAS séparé, sans fusionner ni reconstruire leurs moteurs.
- **Sauvegarde native ATLAS :** `skilltrail.atlas.backup` v1 exporte toutes les données ATLAS ; l'import valide complètement avant écriture, affiche un aperçu des ajouts/doublons/conflits, fusionne de façon idempotente, conserve les versions existantes en cas de conflit, restaure en profil vierge, refuse les doublons au double import et refuse les fichiers corrompus/incompatibles. `ATLAS_BACKUP_ADAPTER` est déclaré dans `academy/labs-atlas.mjs`. Le **format global v1 reste strictement inchangé et n'inclut pas ATLAS** ; le format global v2 n'est pas implémenté.
- **Interface et preuves :** avertissements « memory only/session only » remplacés par la réalité du stockage local ; états `Saving…`, `Saved on this device.`, `Read-only`, `Storage error`/`Not saved.` affichés ; aucune preuve ATLAS n'est intégrée au passeport durable global (section informative seulement). Les liens internes de l'iframe sont corrigés sans changer sandbox/CSP : les fragments internes sont résolus vers `about:srcdoc#cible`, ce qui rend le lien **Skip to main content** et les liens de navigation fonctionnels en Chromium/Firefox/WebKit.
- **Contraintes :** aucun nouveau module pédagogique, aucun JavaScript apprenant, aucun changement de sandbox/CSP, aucune activation publique, aucun changement mobile/Cloudflare/Personal Alpha/QA6, aucun merge/tag/déploiement, aucun service payant, 0 € supplémentaire.

**Conséquences :** documentation `academy/atlas/STORAGE.md`, `ATLAS-ARCHITECTURE.md`, `ATLAS-CURRICULUM.md`, `ATLAS-SECURITY.md`, `BACKUP.md`, `LABS.md`, `PROJECT_STATE.md`, `QA.md`, `HANDOFF.md` ; livrables `ATLAS-PERSISTENCE-01-REPORT.md`, `ATLAS-PERSISTENCE-01.patch` + SHA-256. Push sur la PR brouillon #52 vers `academy/checkpoint-qa` ; verdict READY FOR INDEPENDENT REVIEW uniquement si les workflows obligatoires réussissent sur le SHA final exact et si la revue indépendante confirme le stockage/récupération. Aucun merge, tag, déploiement, changement Cloudflare/Access/Workers/mobile/workflow/packaging, aucune dépense ni donnée personnelle.

## D-024 — 2026-12-19 — Acceptée pour ATLAS PERSISTENCE REVIEW 01 (verdict direction : REVIEW REQUIRED sur `0a62ee00…`)

**Correctifs AP-001, AP-002, AP-003 : validation structurelle uniforme, limites UTF-8 réelles, export natif honnête et récupération texte brute.**

- **AP-001 — validation uniforme :** `validateAtlasStateStructure` (références d'activité/version et contrôles inconnus acceptés structurellement) devient la validation par défaut de la lecture/réouverture (`openAtlasStore`), de l'écriture, de l'import, de l'export, de la fusion et de `creditedSkills`. Les références historiques inconnues restent conservées sans jamais créditer de compétence ; les documents réellement corrompus et versions de schéma incompatibles restent strictement refusés.
- **AP-002 — limites UTF-8 :** `stateBytes = 4 000 000` et `backupBytes = 5 000 000` sont mesurés en octets UTF-8 réels (`utf8ByteLength`, `TextEncoder`). L'état est contrôlé sur `JSON.stringify(doc)` ; la sauvegarde sur sa sérialisation canonique indentée `serializeAtlasBackup` (`JSON.stringify(backup, null, 1)`) à l'export comme à l'import ; l'interface contrôle aussi les octets du fichier et du texte lus. Tout export accepté est réimportable (ASCII, accents, CJK, emojis, indentation JSON et cas limites testés).
- **AP-003 — export des modifications non enregistrées :** `flush()` retourne le rejet de validation en attente (sans bloquer durablement les écritures suivantes). L'interface maintient le brouillon non enregistré le plus récent par élément (mémoire + `sessionStorage`, y compris si `sessionStorage` est indisponible), le conserve à l'écran après navigation/rechargement et ne le remplace jamais par une sauvegarde plus ancienne qui aboutit ensuite. L'export natif refuse de produire un fichier « complet » si un brouillon récent n'est pas dans le document enregistré ; une récupération texte brute distincte et explicite (`atlas-export-recovery`, `.txt` marqué « NOT A NATIVE BACKUP — cannot be imported ») est proposée. Les exports quota/interruption/lecture seule restent possibles avec avertissement explicite ; aucun message `Saved` n'est affiché pour un travail non enregistré.
- **Périmètre et preuves :** aucun nouveau module pédagogique, aucun stockage distant, aucun changement du format global v1, pas de v2, aucune activation publique ATLAS, aucun changement mobile/Cloudflare/Personal Alpha/sandbox/CSP, aucun merge/tag/déploiement, 0 € supplémentaire. Tests permanents en échec avant correction et preuves après correction dans `ATLAS-PERSISTENCE-REVIEW-01-REPORT.md`, logs dans `ATLAS-PERSISTENCE-REVIEW-01-logs/`, CI finale au SHA exact.

## D-025 — 2026-12-19 — Acceptée pour ACADEMY GLOBAL BACKUP V2 (ATLAS PERSISTENCE approuvé sur `8580e25…`)

**Format global v2 additif Finance + Python + ATLAS + préférences, export v1 de compatibilité QA6, journal v2 lié au SHA-256 et refus ATLAS indisponible avant écriture.**

- **Format et registre :** `skilltrail.academy.global-backup` version 2 conserve les sections v1 `finance`, `python`, `preferences` et ajoute la section `atlas` (enveloppe native `skilltrail.atlas.backup` v1) via `ATLAS_BACKUP_ADAPTER` et `registry.backupAdapters()`, sans fusionner les moteurs (Finance localStorage, Python IndexedDB, ATLAS IndexedDB dédiée, préférences séparées). L'inventaire contient les métadonnées et compteurs des quatre sections. Le format global v1 (trois sections, sans ATLAS) et les sauvegardes natives historiques Finance v1 / Python v1-v2 / ATLAS v1 restent lisibles et importables.
- **Compatibilité et mode normal :** un export global v1 de compatibilité QA6 reste explicitement disponible (bouton dédié en mode ATLAS ; export primaire v1 clairement identifié en mode normal). En mode normal ATLAS reste désactivé : sa section est affichée indisponible, aucun export v2 présenté comme complet n'est produit sans elle, et un import v2 contenant ATLAS est refusé explicitement avant toute écriture (y compris avant tout flush de brouillons ou écriture de journal) quand l'adaptateur ATLAS manque.
- **Fiabilité des exports :** l'export v2 attend la confirmation des écritures de chaque laboratoire (Finance confirmée dans l'onglet actif, Python `flushPending` + file IndexedDB incluant le brouillon d'éditeur en attente, ATLAS brouillon en attente vidé/confirmé sans erreur stockage/lecture seule/brouillon non enregistré) ; un échec ou état non confirmé refuse la production d'un fichier complet sans téléchargement. La limite de 20 000 000 octets UTF-8 est mesurée sur le texte final indenté (`serializeGlobalBackup`), les sections Finance/Python/ATLAS sont bornées à 5 000 000 octets UTF-8 réels et les préférences existantes restent inchangées. Les exports natifs et la récupération texte brute ATLAS sont conservés.
- **Journal et récupération :** journal séquentiel `version: 2` (`backupVersion: 2`, sections `finance`/`python`/`atlas`/`preferences`, SHA-256 du fichier, sans copie de données) ; validation intégrale avant modification, aperçu ajouts/doublons/conflits par section, fusion idempotente sans écrasement silencieux (conflits conservés côté courant, y compris ATLAS via sa transaction état+méta à contrôle `rev`), écritures réservées à l'onglet autorisé, reprise explicite après rechargement/fermeture de page, aucun faux succès si une section échoue. Les journaux v1 restent lisibles/repris ; aucune transaction ACID commune multi-moteurs n'est prétendue. En cas d'échec par moteur, Finance/localStorage, Python/IndexedDB et ATLAS/IndexedDB conservent leur état existant et l'état en mémoire de la section concernée est restauré.
- **Interface :** la page Backup affiche le périmètre et la disponibilité de chaque section (Finance, Python, ATLAS, Préférences), les résultats par section de l'export/import, les conflits, les échecs partiels et l'avis de récupération v2 ; aucune modification de la politique d'attribution des compétences ni du passeport durable.
- **Contraintes et preuves :** aucun nouveau contenu pédagogique, aucun JavaScript apprenant, aucune activation publique ATLAS, aucun changement du format global v1, aucun changement mobile/Cloudflare/Personal Alpha/packaging/workflows, aucun merge/tag/déploiement, aucune donnée personnelle, 0 € supplémentaire. Documentation format, matrice de compatibilité v1/v2 et rollback : `academy/BACKUP.md`, `LABS.md` §12, `ATLAS-ARCHITECTURE.md` ; preuves et logs : `ACADEMY-GLOBAL-BACKUP-V2-REPORT.md`, `ACADEMY-GLOBAL-BACKUP-V2-logs/`, tests `global-backup-v2.test.mjs` et `test_global_v2.py`, CI au SHA final exact.

## D-026 — 2026-12-19 — Acceptée pour ACADEMY GLOBAL BACKUP V2 REVIEW 01 (GB-001, verdict attendu `READY FOR INDEPENDENT ACCEPTANCE`)

**Restauration des limites historiques Unicode du format global v1 (Finance/Python en caractères JavaScript) ; limites UTF-8 strictes conservées pour v2 ; preuves de compatibilité avec le véritable code QA6.**

- **GB-001 — cause et correction :** `parseFinanceSection` et `parsePythonSection` appliquaient la nouvelle limite de 5 000 000 octets UTF-8 aux sauvegardes globales v1 via `validateSections`, alors que le contrat QA6 v1 mesure les sections Finance et Python en **caractères JavaScript** (`text.length`) avec une limite globale de 20 000 000 octets UTF-8. La correction paramètre `strictBytes` selon la version : v1 conserve exactement les contrôles historiques (`5 000 000` caractères Finance/Python, limite globale 20 000 000 octets UTF-8 du texte brut/compact), v2 conserve en plus les limites strictes de 5 000 000 octets UTF-8 par section Finance/Python/ATLAS (ATLAS restant à sa limite native). Aucune troncature silencieuse : en v2, un dépassement renvoie une erreur explicite (`… section too large for global version 2 (limit 5,000,000 UTF-8 bytes). No data was truncated. Use the explicit global version 1 compatibility export or the native … export instead.`) sans fichier produit, et les exports v1/natifs restent disponibles.
- **Compatibilité QA6 réelle :** les sauvegardes synthétiques sont produites et relues avec les modules réels du commit QA6 `e96fda55d79c4b41de68b8067cc2713c630588b5` (worktree détaché) : section Python de 2 000 000 caractères CJK / environ 6 001 000 octets UTF-8 et section Finance valide d'environ 10 887 898 octets UTF-8 (sous 5 M caractères et 20 M octets globaux). Avant correction, le candidat `ff3f263` les rejette (`Python section too large (limit 5,000,000 UTF-8 bytes)` / Finance) ; après correction, elles s'importent exactement, se réimportent sans doublon, se réexportent en v1 et sont relues par QA6 ; un journal v1 écrit par QA6 avec la sauvegarde Unicode est repris par le candidat après mise à jour puis supprimé.
- **Tests et contraintes :** test permanent `global-backup-review01.test.mjs` (échoue avant correction : 2 fail / 1 pass sur `ff3f263`, 3/3 après), test navigateur GB-001 dans `test_global_v2.py` (import v1 Unicode, refus v2 explicite sans téléchargement, repli export v1) ; suites Node/ATLAS/globales/standalone/audits et CI au SHA final exact. Aucun nouveau contenu pédagogique, aucun changement architectural inutile, aucune activation publique ATLAS, aucun changement Cloudflare/mobile/Personal Alpha/QA6/workflows, aucune donnée personnelle, aucun merge/tag/déploiement, 0 € supplémentaire. Documentation : `academy/BACKUP.md`, `academy/LABS.md` §12, `academy/QA.md`, `academy/HANDOFF.md`, `ATLAS-SECURITY.md`, `PROJECT_STATE.md` ; rapport : `ACADEMY-GLOBAL-BACKUP-V2-REVIEW-01-REPORT.md`.

## D-027 — 2026-12-19 — Acceptée pour ATLAS SKILL PASSPORT 01 (verdict attendu `READY FOR INDEPENDENT REVIEW`)

**Politique `atlas@1` de crédit par contrôle, passeport durable fonctionnel uniquement quand ATLAS est activé, preuves confirmées uniquement et libellés Backup v1/v2 clarifiés.**

- **LOT A — politique d'évaluation :** `academy/atlas/contract.mjs` conserve `ATLAS_EVIDENCE_POLICY` (`atlas@1`) et les référentiels figés `atlas:<activityId>@<version>` en y ajoutant la correspondance explicite `skillChecks` contrôle → compétence. Trois portes d'intégrité (`document-structure`, `css-contradictions`, `safe-content`) sont obligatoires pour tout crédit ; une compétence n'est créditée que si les portes et tous ses contrôles mappés passent. Un projet partiellement réussi crédite uniquement les compétences réellement démontrées, jamais les six automatiquement ; une porte en échec ne crédite aucune compétence. Les statuts `none`/`Not practised yet`, `not-yet`/`Not yet complete`, `with-help`/`Solved with guidance` et `independent`/`Solved on your own` distinguent absence de pratique, échec, aide et autonomie avec compteurs séparés. Brouillons, aperçus et exécutions ne sont jamais des preuves ; les références historiques inconnues restent visibles et ne créditent rien ; la rétention n'est jamais revendiquée (`retentionClaim: false`, `retention.assessed: false`) faute d'activités distinctes espacées suffisantes dans Module 0. Aucun fait historique n'est réécrit ni migré ; la projection est recalculée depuis les faits conservés.
- **LOT B — passeport durable :** quand ATLAS est activé (`?atlas=1` loopback), `#atlasPassport` affiche les six compétences du Module 0, leur meilleur niveau de preuve, les réussites autonomes et assistées, les tentatives non encore complètes, la mention « Retention not assessed yet », les résultats effectivement obtenus dans le projet professionnel (`atlas.company-page` : date, résultat, contrôles réussis / total, compétences démontrées et non encore démontrées) et l'historique des tentatives avec `evaluationRef`. En mode normal sans activation, aucune section ni interface expérimentale ATLAS n'est exposée. Aucun système de points, note artificielle ou certification professionnelle n'est introduit.
- **LOT C — intégrité des preuves :** `academy/atlas/storage.mjs` expose `confirmedSnapshot()`, mis à jour uniquement après une transaction IndexedDB confirmée ; le passeport durable lit toujours ce snapshot confirmé, jamais le document optimiste de l'éditeur. Une tentative issue d'une écriture en échec ou non confirmée n'est jamais créditée et une erreur de stockage affiche `#atlasPassportStorageNotice`. Tests permanents ajoutés/étendus : `academy/atlas/skill-passport.test.mjs` (politique, correspondance, statuts, projet partiel, rétention, références inconnues, sauvegarde/idempotence/conflits, snapshot confirmé), `academy/atlas/storage.test.mjs` (confirmation après commit, exclusion des tentatives optimistes en échec), `academy/tests/browser/test_atlas.py` (passeport, projet partiel 15/16 puis complet 16/16, historique après rechargement, sauvegarde native restaurée, double import sans double attribution, référence inconnue non créditée, erreur de stockage sans crédit) et `academy/tests/browser/test_global_v2.py` (preuves ATLAS restaurées depuis la sauvegarde globale v2, double import idempotent, libellés de limites v1/v2). Les preuves Finance/Python et leurs référentiels restent inchangés.
- **LOT D — cohérence des informations :** la page Backup distingue désormais dans `#globalLimitsNote` les limites historiques **v1** (sections Finance/Python ≤ 5 000 000 caractères JavaScript, fichier global ≤ 20 000 000 octets UTF-8, aucune limite UTF-8 par section, export v1 sans ATLAS) des limites strictes **v2** dans `#globalV2LimitsNote` (fichier final indenté ≤ 20 000 000 octets UTF-8, sections Finance/Python/ATLAS ≤ 5 000 000 octets UTF-8, refus explicite sans troncature, repli export v1/natifs disponibles), sans aucune modification de la logique de sauvegarde validée. Les textes ATLAS (accueil, panneau de sauvegarde native, page de travail, passeport) indiquent clairement l'inclusion dans la sauvegarde globale v2 et l'exclusion de l'export v1 de compatibilité.
- **LOT E — validation et contraintes :** suites Node ciblées/complètes, navigateur ATLAS et global v2 sur Chromium/Firefox/WebKit, Backup v1, régressions Firefox/WebKit, standalone, référentiels Python, audit Finance, dérive curriculum et CI au SHA final exact ; aucune anomalie intermittente masquée, aucun test supprimé/affaibli, aucun délai augmenté. Aucun nouveau module pédagogique, aucun changement de format de sauvegarde, aucun JavaScript apprenant, aucune activation publique ATLAS, aucun changement mobile/Cloudflare/Personal Alpha/QA6/workflows, aucune donnée personnelle, aucun merge/tag/déploiement, 0 € supplémentaire. Documentation : `ATLAS-CURRICULUM.md` §4 (tableau de correspondance), `ATLAS-ARCHITECTURE.md` §13, `ATLAS-SECURITY.md`, `academy/atlas/STORAGE.md` §7, `academy/BACKUP.md`, `academy/LABS.md` §13, `academy/PROJECT_STATE.md`, `academy/QA.md`, `academy/HANDOFF.md` ; rapport : `ATLAS-SKILL-PASSPORT-01-REPORT.md`, patch cumulatif + SHA-256, logs.

## D-028 — 2026-12-19 — Acceptée pour ATLAS MODULE 01 (verdict attendu `READY FOR INDEPENDENT REVIEW`)

**Correction ciblée du passeport (rejets de validation et lecture seule), première tranche CSS layout & responsive design, sous-ensemble CSS sûr étendu, projet e-commerce fictif responsive et référentiels Module 1 append-only.**

- **LOT A — passeport :** `#atlasPassport` prend en compte `lastWriteError` en plus de `store.error()` ; un rejet de validation de stockage (`pendingRejection` conservé par le stockage, même avec `store.error()` null) n'est jamais crédité et affiche `#atlasPassportStorageNotice` « ATLAS write refused by storage validation » avec le message de limite exact. En onglet lecture seule, les preuves confirmées restent visibles et `#atlasPassportReadOnlyNotice` explique que les nouvelles vérifications/aides de l'onglet ne sont ni enregistrées ni créditées. Tests navigateur permanents : rejet de validation par limite d'état 4 000 000 octets, lecture seule avec tentative locale non créditée.
- **LOT B — Module 1 :** `academy/atlas/content.mjs` (version de contenu 2) ajoute `ATLAS_MODULE_1` (`module1-layout-responsive`) avec six activités progressives (`atlas.layout-flex-row`, `atlas.layout-align-distribute`, `atlas.layout-grid-cards`, `atlas.layout-fluid-panel`, `atlas.layout-media-query`, `atlas.layout-mobile-first`) et le projet `atlas.storefront-collection`. Chaque item fournit explication, exemple guidé, tâches, exercice avec aperçu, trois indices, solution de référence, contrôles déterministes et compétences versionnées. L'interface affiche concept/exemple guidé, regroupe les activités par module et offre les largeurs d'aperçu `Mobile 375px`, `Desktop 900px`, `Fit panel`.
- **LOT C — mini-projet professionnel :** `atlas.storefront-collection` (Harbor & Pine, e-commerce fictif) réutilise le HTML sémantique/accessible et le box-model du Module 0 pour une page collection responsive : navigation Flexbox qui wrap, trois cartes produit, conteneur fluide, grille une colonne mobile puis trois colonnes desktop, gap, padding/bordure et une seule media query mobile-first `min-width`. Aucune simulation globale d'entreprise e-commerce n'est implémentée ; le projet reste compatible avec cette vision future (entreprises fictives, aucun achat/formulaire/backend/JavaScript apprenant).
- **LOT D — moteur sûr :** `academy/atlas/css.mjs` ajoute un sous-ensemble borné (`align-content`, `justify-items`, `align-self`, `justify-self`, `flex-shrink`, `flex-basis`, `grid-template-columns`, `grid-template-rows`, `grid-auto-flow`, et `@media` limité à une condition unique `(min-width: longueur)` ou `(max-width: longueur)` en `px`/`rem`/`em`). `sanitizeCss` sérialise les blocs valides ; `createStyleEngine`/`evaluate.mjs` évaluent les règles à 320 px et 1280 px ; `checks.mjs` ajoute les contrôles Module 1 et vérifie les contradictions dans les deux viewports. Les syntaxes non prises en charge (`and`/OR, `prefers-*`, `@media` imbriqué, `repeat()`, `minmax()`, `calc()`, `min()`/`max()`/`clamp()`, raccourcis `flex`/`grid`, `position`, `float`, tracks invalides/négatifs) sont explicitement refusées et échouent `safe-content`. La CSP interne et l'iframe `sandbox=""` sont inchangées ; aucun JavaScript apprenant, aucune ressource externe. Une analyse statique n'est jamais présentée comme une validation complète du rendu responsive : les tests navigateur vérifient les styles calculés réels à 375 px et 900 px.
- **LOT E — compétences et régressions :** six nouvelles compétences Module 1 versionnées (`web.flexbox-layout.apply`, `web.flex-alignment.apply`, `web.grid-layout.apply`, `web.relative-sizing.apply`, `web.media-queries.apply`, `web.mobile-first-layout.apply`), sept référentiels `@1` ajoutés en append-only dans `academy/atlas/contract.mjs` (aucun référentiel Module 0 modifié), mapping dans `curriculum/atlas.json` et projet `atlas-storefront-collection` disponible appliquant les concepts Module 0 + flexbox-grid-responsive. La rétention reste non revendiquée. Tests permanents `module01.test.mjs` (curriculum, parseur/sanitizer, solutions/alternatives/erreurs/contournements, preview/CSP, crédit partiel du projet) et navigateur `test_atlas.py` (concept/exemple guidé, rendu réel mobile/desktop, media query réelle, passeport 12 compétences, projet 20/20, LOT A) ; suites complètes et CI au SHA final exact dans `ATLAS-MODULE-01-REPORT.md`.
- **Contraintes :** aucun changement des formats de sauvegarde (natifs Finance/Python/ATLAS, global v1/v2, journaux inchangés), aucun nouveau module hors première tranche Module 1, aucune activation publique ATLAS, aucun changement mobile/Cloudflare/Personal Alpha/QA6/workflows/packaging, aucune donnée personnelle, aucun merge/tag/déploiement, 0 € supplémentaire. Documentation : `ATLAS-CURRICULUM.md` §3/§5, `ATLAS-ARCHITECTURE.md` §2/§4/§13/§14, `ATLAS-SECURITY.md`, `academy/atlas/STORAGE.md` §7, `academy/BACKUP.md`, `academy/LABS.md` §13/§14, `academy/PROJECT_STATE.md`, `academy/QA.md`, `academy/HANDOFF.md` ; rapport, tableau du curriculum, correspondance compétences/activités/contrôles, limites résiduelles et logs dans `ATLAS-MODULE-01-REPORT.md` et `ATLAS-MODULE-01-logs/`.
