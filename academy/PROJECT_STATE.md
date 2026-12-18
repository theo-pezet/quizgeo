# Skilltrail Academy — état courant

- **Dernière mise à jour :** 2026-12-18 (FORGE 7 — Towards AI Engineering)
- **Base de la mission FORGE 7 :** `academy/forge-6` @ `81d572b5bc42cd70df7392b25e58e3746ef612ff` (accepté après CI)
- **Branche de développement :** `academy/forge-7` (créée depuis `academy/forge-6` ; push et PR brouillon vers `academy/forge-6` uniquement sur cette branche, aucune fusion)

Ce document est la synthèse courante. Les détails chronologiques restent dans `HANDOFF.md` ; les procédures spécialisées dans les documents cités en fin de page.

## Branches et déploiement

- `main` : application mobile et contenu historique ; aucune modification Academy n'y est fusionnée.
- `academy/checkpoint-qa` (`9a35e2e…`) contient la chaîne consolidée et le journal de déploiement QA4 : produit P4 `011d770ee7ea62d0e789ff08e8c7466b6960a7c4` (`academy/consolidation`), packaging `0f930d0f8c1e411bb4a7e4c996a462fc41c38135` (`academy/qa4-packaging`), commit source `8c3be697dfac7302d194e922322eafa7b5129949` (PR #43 et #44 fusionnées), puis commit de journal `9a35e2e…`.
- **Version QA réellement déployée : QA4**, tag `academy-qa/deploy-2026-12-17-qa4` sur `8c3be697…` ; versions Workers et contrôles dans `DEPLOY-QA.md`. Recette indépendante : 39 PASS, 0 FAIL, 1 BLOCKED (second profil hébergé), acceptée avec réserves par la direction technique.
- Le déploiement QA reste distinct du produit : Cloudflare Access protège `skilltrail-qa.theo-pezet.fr`, le Runner Python est sur une origine séparée, et `verify-qa.py` épingle le produit P4 (`011d770…`) avec liste `qa-fixes.json` vide. Toute nouvelle évolution de packaging exige une autorisation distincte.
- `academy/core` porte la mission ACADEMY CORE 01 (contrat commun des laboratoires, découplage progressif, stratégie de stockage, UX-001) ; aucune fusion dans QA et aucun déploiement.
- `academy/forge-6` porte FORGE 6 (Module 6 Web & Data Engineering, Projets 5 SEO Crawl Audit et 6 API Data Pipeline, durcissement LOT 2 des collisions du registre, prolongement `.html` en données inertes) ; aucune fusion dans QA/core et aucun déploiement.
- `academy/forge-7` porte FORGE 7 (Module 7 Towards AI Engineering, Projet 7 Churn Model from Scratch, correction de la source de disponibilité des Projets 2–4, 15 référentiels `py7.*@1` append-only) ; aucune fusion dans QA/forge-6/core et aucun déploiement.
- Personal Alpha (`skilltrail.theo-pezet.fr`) n'est configuré ni déployé par ce dépôt.

## Laboratoires et modules

- **Finance & Analytics** : v1 clôturée pour usage alpha personnel (`FINANCE-LAB-V1.md`) ; 9 chapitres, 73 leçons, 3 missions ; workspace CAC historique ; preuves et politique `evidence.mjs` v2, passeport Finance séparé.
- **FORGE — Python Workspace** : modules 0 à 7 présents, soit 103 activités (module 3 scindé standard library / pandas ; Module 6 Web & Data Engineering : 15 activités sur fixtures locales et transports simulés ; Module 7 Towards AI Engineering : 15 activités NumPy + bibliothèque standard uniquement, sans PyTorch/TensorFlow/scikit-learn ni nouveau package). Projets 1 à 7 implémentés : UTM Cleaner, Campaign Performance Report, A/B Test Re-analysis, Weekly Report Automation, SEO Crawl Audit, API Data Pipeline, Churn Model from Scratch (`ROADMAP.md`, `PYTHON-CURRICULUM.md`). SQLite disponible dans Pyodide 314.0.8 (SQLite 3.39.0, standard library) ; fichiers `.html` inertes jamais rendus ni exécutés ; aucune fusion ATLAS/NEURAL.
- **Passeport Python** : politique `python@2`, `python@1` conservée pour relecture ; référentiels d'évaluation figés par exercice et version (`python/referentials.mjs`, `evaluationRef` sur les nouvelles tentatives, références inconnues signalées sans être comptées) ; 16 entrées `py6.*` + 15 entrées `py7.*@1` ajoutées de façon append-only et manifeste SHA-256 à 106 entrées ; 18 nouvelles compétences au total sur FORGE 6–7 (chacune pratiquée par au moins deux activités) ; 61 compétences Python ; preuves Finance et Python jamais fusionnées. Voir une solution ne donne jamais de preuve autonome (`python@2`).
- **Projet 7 — Churn Model from Scratch (FORGE 7)** : template `churn-model`, dataset synthétique local reproductible `datasets/churn/churn-2026.csv` (1 000 clients, 7 variables, 277 résiliations = 27,7 %, générateur `tools/make-churn-dataset.py`, seed 7101), modules `churn/prepare.py`, `churn/model.py`, `churn/evaluate.py` à compléter, `main.py`/`churn/load.py`/`churn/report.py` fournis, tests indépendants sur données fabriquées (4 tests), grille 8 points, modèle et README/SYNTHESIS. Split train/validation/test avant transformations apprises, scaler sur train uniquement, baseline majoritaire, régression logistique NumPy stable, métriques de confusion, seuil choisi sur validation par coût puis gelé pour un test unique ; sorties déterministes (`metrics.json`, `churn_report.md`, `predictions_test.csv`, `run.log`).
- **Carte des projets (correction FORGE 7)** : `academy/python/content/projects.mjs` est le registre canonique des templates implémentés (`PROJECT_TEMPLATES`, `PROJECT_ID_BY_TEMPLATE`, `AVAILABLE_PROJECT_IDS`) ; `ui.mjs` s'en sert, `curriculum/python-activities.json` expose `availableProjects`, et `curriculum.test.mjs` vérifie la disponibilité par l'union des étapes Projet 1 et de `availableProjects`. Les Projets 1 à 7 sont désormais tous `available` dans la carte (les Projets 2–4 étaient à tort `proposed` alors que leurs templates existaient) ; aucune tentative, preuve, référence ou sauvegarde historique n'a été modifiée.
- **Projets 5 et 6 (FORGE 6)** : templates multi-fichiers sur la page Projects, fichiers modèles à compléter, tests propres sur données fabriquées, grille d'auto-évaluation en 8 points et réponse modèle ; Projet 5 combine corpus HTML local et export crawl explicite (statuts/redirections/erreurs réseau jamais déduits du HTML), Projet 6 simule pagination/retries/validation/déduplication/SQLite idempotent/exports déterministes avec transport injecté et jeton de démonstration local. Les deux tournent et exportent dans le Runner isolé.
- **Autres laboratoires** (ATLAS, NEURAL, SEO/GEO, Paid Acquisition, Marketing Strategy, CMO Leadership) : entrées planifiées, métadonnées seules, aucun contenu ni activité.
- **Contrat commun (CP-012, `academy/core`)** : `academy/labs.mjs` définit `defineLab`/`createLabRegistry` (contrat léger, pas de plugins distants) ; `academy/labs-finance.mjs` et `academy/labs-python.mjs` intègrent les deux laboratoires existants ; `academy/ui-kit.mjs` extrait les primitives d'interface du shell ; `academy.mjs` résout pages, actions, événements, formulaires, passeport et bannières de révision via le registre. Détail dans `LABS.md`. **LOT 2 (`academy/forge-6`)** : les revendications multiples de page, action, formulaire ou section de sauvegarde échouent désormais explicitement (plus de choix silencieux du premier laboratoire) ; conventions de nommage/responsabilité documentées dans `LABS.md` §3.1 et couvertes par `labs.test.mjs`.
- **Stockage / sauvegardes (CP-013)** : Finance `localStorage` (`skilltrail.academy.finance.v3` + legacy v1/v2), Python IndexedDB (`skilltrail-python`), préférences séparées, moteurs non fusionnés ; sauvegardes natives Finance `skilltrail.academy.backup` v1 et Python `skilltrail.python.backup` v1/v2 ; sauvegarde globale `skilltrail.academy.global-backup` v1 via la page **Backup** (aperçu, fusion idempotente, journal lié au SHA-256, reprise). Les descripteurs `backup` des laboratoires sont validés par `validateBackupAdapter` et exposés par `registry.backupAdapters()` ; le format global v1 reste inchangé. Stratégie future (v2 additive) dans `LABS.md`.

## Anomalies et limites de validation

- **QA :** QA-001 à QA-004 résolues (voir `DEPLOY-QA.md`). QA4 déployée et acceptée avec réserves après recette indépendante (restauration dans un second profil hébergé BLOCKED, couverte en contexte isolé sur la source exacte S avec l'export hébergé).
- **Corrigées sur `academy/consolidation` / QA4 :** CP-002, CP-003, CP-005, CP-008, CP-015, DR-001, DR-002, DR-003, CP-011/CP-012/CP-013 (première version sur `academy/core`), UX-001 (libellés d'activités restaurées distincts sur `academy/core`).
- **Ouvertes ou à traiter :** CP-001 (verrou Firefox), CP-004 (généralisation), CP-006 (lecteur d'écran CodeMirror), CP-007 (confirmation de sauvegarde en défaillance), CP-009 (frontières du Runner), CP-010 (précision numérique), CP-014 (test multifichier intermittent) ; UX-002 et UX-004 (observations ergonomiques QA4 enregistrées, aucune refonte graphique lancée) ; UX-003 (proposition d'identification de version chargée dans `UX-003-VERSION-PROPOSAL.md`, en attente d'autorisation packaging). Voir `QA.md`.
- **Limites :** validation locale Windows/Chromium et CI Linux ; Firefox/WebKit/mobiles non validés par la recette hébergée QA4. Le workspace CAC historique et les panneaux de sauvegarde natifs Finance restent des ports shell temporaires. Le format global v1 reste limité aux sections Finance/Python/Préférences ; un futur laboratoire avec données nécessitera un format v2 additif approuvé.

## Prochaines priorités

1. Revue indépendante de `academy/forge-7` (Module 7, Projet 7, correction carte des projets) et de la PR brouillon vers `academy/forge-6`, puis des branches `academy/forge-6`/`academy/core`.
2. Clôture de FORGE : audit final (isolation multi-moteurs, migration réelle, CI scientifique verte sur deux runs consécutifs, test utilisateur de Théo) ; aucun démarrage d'ATLAS/NEURAL sans mission dédiée.
3. Décider UX-003 et, si autorisé, évolution de packaging distincte pour exposer la version chargée.
4. Vérifications complémentaires restantes : CP-001, CP-004, CP-006, CP-007, CP-009, CP-010, CP-014, UX-002, UX-004 ; surveiller les tests `test_warm_start_with_service_worker` et CP-014.

## Références

- `AGENTS.md` : règles communes Academy.
- `QA.md` : stratégie de tests, commandes, registre des anomalies.
- `DECISIONS.md` : décisions architecturales et techniques.
- `HANDOFF.md` : historique détaillé jusqu'à Forge tranche 5 et missions FORGE 6–7 (et notes QA dans `DEPLOY-QA.md`).
- `ROADMAP.md`, `content/PROGRAM.md`, `FINANCE-LAB-V1.md` : produit et contenus Finance.
- `PYTHON-WORKSPACE.md`, `PYTHON-CURRICULUM.md`, `TESTING-PYTHON.md`, `python/PROTOCOL.md`, `python/STORAGE.md` : FORGE et Runner.
- `LABS.md` : contrat commun des laboratoires, registre, intégration Finance/Python, stratégie de stockage et sauvegarde.
- `BACKUP.md` : formats Finance/Python/global, limites, aperçu, fusion, journal et contrat de récupération.
- `UX-003-VERSION-PROPOSAL.md` : proposition d'identification de la version applicative chargée.
- `DEPLOY-QA.md` : procédure de déploiement QA, rollback, journal de release.
- `curriculum/README.md` : carte commune mobile ↔ Academy et politique de dérive.
