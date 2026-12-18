# Skilltrail Academy — stratégie de tests et registre des anomalies

## Niveaux de vérification

Distinguer systématiquement, et le dire dans chaque rapport :

1. **Analyse statique** : lecture du code, des documents, des différences Git.
2. **Test unitaire** : fonctions pures, stockage simulé, contenus et référentiels (`node --test`).
3. **Test de contenu Python** : solutions, starters et réponses fausses exécutés dans Pyodide, avec les bibliothèques scientifiques lorsqu'elles sont requises (`academy/python/content.test.mjs`).
4. **Test navigateur** : parcours réels dans Chromium/Firefox/WebKit via Playwright (`academy/tests/browser/`).
5. **Validation sur site hébergé** : contrôles externes et Access sur QA (`DEPLOY-QA.md`).
6. **Validation utilisateur** : usage réel par le fondateur ; aucune conclusion automatique.

Un code de sortie 0 ne suffit pas si des tests ont été ignorés. Ne jamais modifier un test existant pour obtenir une CI verte. Un test non exécuté est signalé comme non exécuté ; un test impossible comme `BLOCKED`.

## Prérequis et commandes

Outils : Git, Node.js 22, Python 3.12, `npm`, dépendances de `academy/tests/requirements.txt` (`pytest==9.1.1`, `playwright==1.63.0`), Chromium (puis Firefox/WebKit selon les tests), runtime Pyodide `314.0.8` et wheels scientifiques épinglées.

```sh
# Runtime Python local (une fois, ignoré par Git)
./academy/python-runner/fetch-pyodide.sh
python3 academy/tools/fetch-pyodide-packages.py numpy pandas matplotlib scipy tzdata

# Tests unitaires + contenus (Node 22)
node --test "academy/**/*.test.mjs"

# Serveur local deux origines
python3 academy/tools/serve-python.py

# Tests navigateur
python3 -m pip install -r academy/tests/requirements.txt
python3 -m playwright install chromium
python3 -m pytest academy/tests/browser -v -p no:cacheprovider

# Isolation Runner en Firefox/WebKit (selon CI)
PY_BROWSERS=firefox,webkit python3 -m pytest academy/tests/browser/test_python.py -v -p no:cacheprovider

# Audit Finance, preview, packaging QA
node academy/tools/audit.mjs
node academy/tools/build-standalone.mjs academy/dist/skilltrail-academy.html
python3 academy/tools/build-qa.py
python3 academy/tools/verify-qa.py qa-dist
```

### Points de vigilance environnement

- Les tests de contenu Python nécessitent Pyodide ; les exercices pandas/SciPy/matplotlib/tzdata sont **ignorés** si leurs wheels ne sont pas présentes. Vérifier explicitement qu'ils ont été exécutés.
- `academy/tests/scientific/bench.py` lit explicitement le CSV/JSON en UTF-8, importe les modules via `file://`, écrit en UTF-8 et n'utilise plus de marqueurs non ASCII dans le résumé : les 13 contrôles passent localement avec les wheels (CP-015).
- Sous Windows, le checkout doit préserver les fins de ligne LF (`core.autocrlf=false`) : les tests lisent les CSV et le bundle CodeMirror avec des empreintes/parseurs sensibles aux CRLF. Un alias `python3` est attendu par certains tests.
- Le harnais Node Pyodide utilise `fileURLToPath` pour l'URL du runtime ; le test ZIP échange du JSON avec le sous-processus Python et décode strictement l'UTF-8, sans dépendre de la page de code ni des fins de ligne de la console. Les outils `academy/tools/*.mjs` détectent leur exécution directe via `pathToFileURL`.
- `python-scientific-stack.yml` ne s'exécute sur push que pour `academy/forge` ; `academy-tests.yml` installe Pyodide sans les wheels scientifiques et ignore donc ces exercices sur `academy/checkpoint-qa`. Toute validation scientifique doit être lancée explicitement ou couverte par le job scientifique.

## CI et garde-fous

- `academy-tests.yml` : tests unitaires, dérive curriculum (rapport), tests navigateur, isolation Firefox/WebKit, preview HTML.
- `python-scientific-stack.yml` : wheels vérifiées sha256, benchmark et contenu Python scientifique ; déclenchement manuel ou push `academy/forge`. Depuis FORGE 6, `bench.py` exécute aussi les Projets 5 (SEO Crawl Audit) et 6 (API Data Pipeline) dans le Runner réel avec leurs fichiers modèles, tests propres et point d'entrée ; depuis FORGE 7, il exécute en plus un contrôle sigmoïde stable NumPy (Module 7) et le Projet 7 (Churn Model from Scratch) avec ses 3 fichiers modèles, ses 4 tests propres et `main.py` dans le Runner réel.
- **FORGE 6 (`academy/forge-6`)** : les tests navigateur `test_seo_crawl_audit_project_runs_in_runner` et `test_api_data_pipeline_project_runs_in_runner` prouvent qu'un template incomplet échoue à ses propres tests dans le Runner puis passe avec les fichiers modèles (5/5 tests chacun, sortie `main.py` attendue). Aucun test existant n'a été affaibli ; les contrôles de contenu exécutent les 15 activités `py6.*` (solutions sur 4 graines, starters et réponses fausses en échec).
- **FORGE 7 (`academy/forge-7`)** : `curriculum.test.mjs` et `forge7.test.mjs` vérifient que les Projets 2–7 (templates enregistrés dans `academy/python/content/projects.mjs`) et le Projet 1 (étapes) sont `available` dans la carte sans toucher aux preuves/tentatives historiques ; `forge7.test.mjs` couvre aussi les 6 nouvelles compétences (≥ 2 activités, référentiels figés, revues), la politique solution vue = `with-help`, l'export/fusion idempotent et l'historique de projet, et le contrat du dataset synthétique (1 000 lignes, 277 churn, pas d'import interdit). Les tests de contenu exécutent les 15 activités `py7.*` (solutions avec NumPy, starters et réponses fausses en échec ; une vérification locale dédiée a contrôlé les 13 exercices codés sur 4 graines, le harnais de contenu utilisant 2 graines standard pour les exercices à package) ; `bench.py` et les tests navigateur `test_module7_exercise_runs_in_runner` / `test_churn_model_project_runs_in_runner` couvrent le Runner réel (ces deux tests navigateur sont explicitement ignorés dans une copie sans wheel NumPy ; la CI scientifique exécute le benchmark et les tests de contenu avec wheels). Les tests du Projet 7 vérifient explicitement l'absence de fuite (inversion des seules étiquettes de test -> scaler, poids, baseline, seuil et métriques de validation inchangés ; mutation des features validation/test -> scaler/poids inchangés), la stabilité numérique (sigmoïde/log-loss aux logits extrêmes, colonne constante), les gradients par différences finies et les cas dégénérés (métriques `None`, seuils, L2).
- `academy-qa-build.yml` : build et vérification des bundles QA sans secret.
- `academy-qa-deploy.yml` : tags `academy-qa/*` uniquement, environnement `academy-qa` avec approbation, aucun déploiement depuis une branche/PR. Voir `DEPLOY-QA.md`.
- Les workflows mobiles et `AGENTS.md` racine ne font pas partie du périmètre Academy.

## Recette QA3 — état documenté

- Contrôles externes QA3 : 19/19 réussis selon `DEPLOY-QA.md`.
- Contrôle navigateur réel documenté : Chrome ordinateur uniquement (démarrages successifs, pandas/NumPy, reprise d'écriture QA-002, sauvegarde, projet multifichier).
- Recette complémentaire du briefing : 25 contrôles, 22 PASS, 0 FAIL, 3 BLOCKED sur la récupération/restauration des sauvegardes. Non rejouée localement pendant la fondation.
- **Limites :** Firefox, Safari, mobiles physiques non validés par QA3 ; restauration dans un profil vierge et double import non démontrés au niveau produit ; les tests hébergés ne sont pas exécutés depuis la machine locale.

## Anomalies résolues sur QA

| ID | Sujet | Correction QA |
|---|---|---|
| QA-001 | Python ne démarrait plus après la première visite | Runner chargé depuis `/`, cache Service Worker v2, réponses redirigées exclues, diagnostic renforcé |
| QA-002 | Onglet en lecture seule après fermeture du premier | Reprise explicite « Resume saving here », code conservé comme révision d'import, jamais écrasé |
| QA-003 | Missions existantes absentes du catalogue | Missions Finance listées dans la page Missions |
| QA-004 | Messages de démarrage/exécution/sauvegarde ambigus | États distincts, conseil `serve-python.py` masqué en hébergé, « Saved » seulement après écriture confirmée |

## Anomalies ouvertes et suivi

| ID | Priorité | Sujet | État / note |
|---|---|---|---|
| CP-001 | — | Concurrence entre onglets sous Firefox | Revu QA5 : reprise explicite `test_lock_recovery_keeps_typed_code` exécutée localement sous Chromium, Firefox et WebKit et en CI ; un seul écrivain, code de l'onglet lecture seule conservé, aucune perte de révision. Aucun écart reproduit ; la concurrence multi-onglets reste couverte par des scénarios ciblés, pas par une preuve exhaustive. Détails et limites dans `QA5-RELEASE-GATE-REPORT.md`. |
| CP-002 | P1 | Cas limites statistiques de proportions | Corrigé sur `academy/consolidation` (fondation 02, Python puis JavaScript) : `rel=None`, `z`/`p=None` si variance groupée nulle, z-test non applicable, entrées invalides refusées, appelants JS protégés contre `null` ; à valider en revue indépendante |
| CP-003 | P1 | Versionnement historique des preuves | Corrigé sur `academy/consolidation` (fondation 01) et durci (fondation 02) : référentiels figés + `evaluationRef` + manifeste SHA-256 append-only, conflits d'import et références inconnues couverts ; à valider en revue indépendante |
| CP-004 | — | Généralisation des évaluations | Revu QA5 sur graines complémentaires hors jeux usuels (`[1,2,3,12345]` / `[1,12345]`) : les 91 exercices codables (toutes les activités hors questions, y compris celles à packages scientifiques) passent leurs tests avec leur solution sur les graines 17 et 99991 ; starters et réponses fausses déclarées échouent sur la graine 4243 ; aucune activité ignorée. Aucun défaut reproductible, tolérance inchangée. Détails dans `QA5-RELEASE-GATE-REPORT.md`. |
| CP-005 | — | `month_to_date` le premier du mois | Corrigé sur `academy/consolidation` (fondation 02) : `py5.periods` v2, `month_to_date=None` le 1er, intervalles inclusifs les autres jours, référentiel v1 conservé ; à valider en revue indépendante |
| CP-006 | — | Accessibilité lecteur d'écran CodeMirror | Toujours ouverte / **NOT TESTED** : aucun lecteur d'écran réel (NVDA, VoiceOver) n'est disponible dans l'environnement de validation ; l'audit final vérifie seulement le code ARIA, le clavier et les tests navigateur existants (option CodeMirror non par défaut). Aucune prétention de test lecteur d'écran. |
| CP-007 | — | Confirmation prématurée des sauvegardes | Corrigé QA3 en usage normal ; revu QA5 : test navigateur `test_cp007_python_save_failure_is_reported_not_confirmed` avec échec d'écriture IndexedDB injecté (jamais « Saved », code non persisté, message d'échec explicite) et scénarios d'import QA4→QA5 avec erreurs injectées. |
| CP-008 | P1 | Défaillance et saturation du stockage | Corrigé/couvert sur `academy/consolidation` : quota Finance, échec `put` IndexedDB, journal non inscriptible/corrompu/non effaçable, import partiel, reprise idempotente, onglet lecture seule, préférences en échec ; données existantes préservées. Revu QA5 avec la sauvegarde globale QA4 réelle importée dans QA5 : échecs injectés localStorage Finance et IndexedDB Python, existant préservé, journal et reprise contrôlée vérifiés (`tools/validate-upgrade-qa4-qa5.py`). |
| CP-009 | — | Isolation du Runner | Revu QA5 sans affaiblissement des CSP ni des origines : tests ajoutés `test_cp009_message_limits_and_structure` (types, identifiants, timeouts, tests, fichiers et chemins projet hors limites rejetés) et `test_cp009_imported_html_is_inert_and_output_is_escaped` (HTML importé inerte, sorties/erreurs échappées) ; couverture existante conservée pour sondes d'isolation, en-têtes, arrêt/reprise et démarrage à chaud, exécutée en Chromium, Firefox et WebKit. Aucune évasion reproduite. |
| CP-010 | — | Précision numérique | Revu QA5 sans modification de tolérance : `round2` vérifié sur 18 001 millièmes exacts (dont 1 800 demi-centimes positifs/négatifs, règle demi-unité hors de zéro) ; CDF binomiale, Fisher exact bilatéral et intervalle de Wilson comparés à des calculs indépendants (combinatoire entière / formule fermée) sur des cas complémentaires ; aucune dérive ni règle arbitraire reproduite. Détails dans `QA5-RELEASE-GATE-REPORT.md`. |
| CP-011 | — | Découplage progressif du frontend | Première extraction sur `academy/core` : primitives UI dans `ui-kit.mjs`, contrat/registre dans `labs.mjs`, adaptateurs Finance/Python ; le shell délègue pages, actions, événements, formulaires, passeport et révisions via le registre. Workspace CAC historique conservé comme port Finance ; pas de framework ni réécriture complète |
| CP-012 | — | Contrat commun des laboratoires | Première version sur `academy/core` : `defineLab`/`createLabRegistry` (`labs.mjs`), intégration Finance et Python (`labs-finance.mjs`, `labs-python.mjs`), fixture `atlas-fixture` non publiée démontrant un troisième laboratoire sans modification du noyau. Voir `LABS.md`. **LOT 2 sur `academy/forge-6`** : collisions de page/action/formulaire refusées explicitement à la résolution et sections de sauvegarde dupliquées refusées à la construction ; conventions `LABS.md` §3.1 et tests de collision dans `labs.test.mjs` |
| CP-013 | — | Harmonisation de la persistance | Stratégie et extension non destructive sur `academy/core` : descripteurs `backup` validés et exposés par le registre (Finance localStorage v1 ; Python IndexedDB v1/v2), format global v1 inchangé, moteurs non fusionnés, futur format global v2 additif proposé. Voir `LABS.md` §6 |
| CP-014 | — | `test_project_workspace` intermittent | Ouvert / sous surveillance : passages répétés ciblés QA5 et **dix exécutions consécutives** de la clôture finale documentés dans `FORGE-FINAL-GATE-01-REPORT.md` (durées, résultats, échecs éventuels). Conserver la sortie pytest intégrale en cas de récidive. |
| CP-015 | — | Benchmark scientifique non vert sous Windows | Corrigé sur `academy/consolidation` : lecture UTF-8, import file URI, résumé UTF-8/ASCII ; 13/13 contrôles PASS, écart KPI expliqué par le signe € mal décodé |
| DR-001 | P1 | Ambiguïté des exports Finance/Python | Corrigé sur `academy/consolidation` : page Backup centrale, format global versionné, libellé Finance corrigé ; anciens exports conservés |
| DR-002 | P1 | Restauration et double import non démontrés | Démontré en profils navigateur isolés (Chromium) : exports natifs Finance/Python, restauration, rechargement, double import, conflits ; préférence de thème Finance désormais réellement exportée |
| DR-003 | P1 | Journal de reprise non lié au fichier sélectionné | Corrigé sur `academy/consolidation` : SHA-256 du fichier dans le journal, autre fichier refusé sans remplacement, abandon explicite conservant les données importées, compatibilité journaux antérieurs, fermeture réelle de page testée |
| UX-001 | — | Message de restauration répétant « Deep work » pour des activités différentes | Corrigé sur `academy/core` : libellés fournis par `describeSessionSlot` (Finance distingue Training, Deep work, leçons et revues) ; test unitaire `labs.test.mjs` et test navigateur `test_backup.py::test_restored_session_labels_distinguish_learning_activities` ; données restaurées inchangées |
| UX-002 | — | Observation ergonomique QA4 (hors périmètre ACADEMY CORE 01) | Enregistrée ouverte ; aucune description détaillée supplémentaire ni refonte graphique dans la clôture Forge ; libellé à qualifier avec la direction technique. Reste ouverte après QA5 et la clôture Forge. |
| UX-003 | — | Identifier clairement la version applicative chargée | Implémenté pour QA5 sur `academy/qa5-candidate` (autorisé) : `academy/version.mjs` charge `version.json` même origine avec repli local honnête, `academy/version.json` source marque `release: local` ; le packaging QA5 génère les métadonnées exactes depuis `release.json` (source P5, produit P5, Pyodide, packages) et `verify-qa.py` vérifie leur correspondance. Tests `version.test.mjs`, navigateur `test_ux003_version_badge_local_packaged_invalid_and_absent` et tests négatifs packaging. Aucun secret, appel externe, télémétrie ni changement de workflow. |
| UX-004 | — | Observation ergonomique QA4 (hors périmètre ACADEMY CORE 01) | Enregistrée ouverte ; aucune description détaillée supplémentaire ni refonte graphique dans la clôture Forge ; libellé à qualifier avec la direction technique. Reste ouverte après QA5 et la clôture Forge. |
| QA-005 | — | Rejet transitoire `bad project file` au premier lancement QA5 d'un projet `.html` | Reproduit sur profil QA4 conservé (cache Service Worker `v2` servant l'ancien `runner.mjs` avant activation de `v3`). Corrigé sur `academy/forge-final-gate` : diagnostic de cache présenté comme une cause possible (pas une certitude), message apprenant adapté à l'état réel de persistance (QA-006), sans perte de fichiers et sans fausse mention « No test file found » ; tests navigateur ajoutés. Le cache `v3` était déjà dans P5. **Déployé dans QA6** (`e96fda55…`, P6 `855d41b…`) ; scénario ancien Runner en cache non reproduit sur QA6 hébergée. |
| QA-006 | P1 | Confirmation de sauvegarde inconditionnelle dans le message QA-005 | Reproduit sur `65077bf` : en onglet lecture seule, après échec IndexedDB injecté ou pendant une écriture asynchrone en attente, le message QA-005 affirmait « Your files are saved. » alors que `#pySaved` indiquait « Not saved… » / « Saving… » et que la modification n'était pas persistée. Corrigé sur `academy/forge-final-gate` : attente de l'état réel de persistance (`saveProjectForRun`), message par état (`Saved on this device`, `Saving…` avec « Do not reload yet », lecture seule/échec avec `Export (.zip)` avant rechargement), export ZIP incluant le tampon courant de l'éditeur, diagnostic de cache non catégorique, indication à conserver si le problème persiste après rechargement ; 5 tests navigateur permanents (sauvegarde réussie, lecture seule, échec IndexedDB, écriture en attente, rejet sans HTML). **Review 03 :** reproduit sur `eb75f35` — une nouvelle édition après confirmation (ou pendant une écriture en attente) laissait le message affirmer la sauvegarde des dernières modifications et conseiller un rechargement, et une ancienne confirmation asynchrone pouvait s'appliquer au nouveau contenu ; corrigé par invalidation du message/du jeton à chaque `input()`, incrément de séquence pour bloquer les confirmations anciennes, formulation « code from this run » distincte des modifications ultérieures et mention prudente de la portée de l'export ZIP (fichier actif non persisté seulement, pas les éditions antérieures abandonnées dans d'autres fichiers) ; 2 tests de non-régression supplémentaires. **Déployé dans QA6** (`e96fda55…`, P6 `855d41b…`). |
| UX-005 | — | Texte d'import ZIP omettant l'extension `.html` | Corrigé sur `academy/forge-final-gate` : le texte d'aide liste désormais `.py, .csv, .json, .txt, .html, .md` ; test navigateur ajouté. **Déployé dans QA6** (`e96fda55…`, P6 `855d41b…`). |

**Publication QA6 (2026-12-18) :** source `e96fda55d79c4b41de68b8067cc2713c630588b5`, produit P6 `855d41b5b82263d1eaf2f795fadee6c4d7813ae5`, tag `academy-qa/deploy-2026-12-18-qa6`, workflow run `50357671098` réussi, Workers Academy `244e5cef-65a7-484d-bd05-8a216ea74180` / Runner `6eb92213-2377-41be-8101-d3fb30f1a52e`, 21 contrôles externes réussis. Recette Chrome indépendante : démarrage Python 2,1 s, CTR 2,72 %, lecture HTML dans un projet SEO, persistance après rechargement, isolation des écritures entre onglets, preuves historiques examinées conservées. **Réserves :** scénario ancien Runner en cache non reproduit sur QA6 hébergée ; Firefox, Safari et appareils mobiles physiques non retestés sur cette version hébergée ; CP-006, CP-014, UX-002, UX-004 restent à surveiller.

**ATLAS foundation 01 (`academy/atlas-foundation`, non fusionnée/déployée) :** prototype Module 0 HTML/CSS local en mémoire uniquement, aucun adaptateur `backup` actif, aucune participation au Backup global v1, activation publique bloquée jusqu'à validation du contrat de récupération. Tests : unitaires `academy/atlas/atlas.test.mjs` + `curriculum.test.mjs`, navigateur `academy/tests/browser/test_atlas.py` (Chromium/Firefox/WebKit), non-régression. Limites assumées : pas de JavaScript apprenant, formulaires/images/SVG/iframes exclus, pas de notation de la beauté visuelle ; CP-006 lecteur d'écran non testé pour le textarea ATLAS. Voir `ATLAS-FOUNDATION-01-REPORT.md`.

**ATLAS FOUNDATION REVIEW 01 (`academy/atlas-foundation`, candidat `7295d487…` + correctifs, non fusionnée/déployée) :** les 4 défauts P0 (document sans `<body>` accepté, valeurs CSS invalides acceptées, `body { display: none; }` accepté, `<script>` dans `<head>` non signalé) et le défaut de contrat ont d'abord été reproduits par 5 tests permanents en échec (5 fail / 0 pass), puis corrigés : squelette HTML réel et `<body>` visible, validation CSS par propriété, moteur statique de sélecteurs/cascade avec spécificité complète et détection des contradictions, audit des éléments interdits dans tout le document non rendu (têtes dupliquées/imbriquées, racine), contrat de preuves durci (dates réelles, contrôles individuels, cohérence activité/version/`evaluationRef`, chronologie d'aide, doublons/orphelins, référentiels figés append-only, références historiques inconnues préservées sans crédit, JSON local non infalsifiable), et **désactivation locale par défaut** : ATLAS n'est enregistré qu'avec `?atlas=1` sur loopback en développement local ; en mode normal/hébergé `Web Development` reste planifié et aucune page/action/preuve/passeport ATLAS n'est accessible (mécanisme produit, pas frontière de sécurité). Tests : `review01*.test.mjs` (17 tests) + suite ATLAS ciblée **41/41**, suite Node complète **280/280**, navigateur `test_atlas.py` **25/25 sur Chromium/Firefox/WebKit** (8 tests × 3 moteurs + simulation origine hébergée), Chromium complet **104 passed / 1 timeout transitoire `#nav button`** (relancé seul 1 passed, aucun délai augmenté), Firefox/WebKit ciblé **10/10**, standalone **2/2**, manifeste référentiels Python **106 OK**, audit Finance/`--check` et dérive curriculum exit 0. Limites assumées : pas de JavaScript apprenant, formulaires/images/SVG/iframes exclus, pas de notation de la beauté visuelle, moteur statique sans héritage/layout/polices réelles ni HTML5 complet ; CP-006 lecteur d'écran non testé pour le textarea ATLAS. Voir `ATLAS-FOUNDATION-REVIEW-01-REPORT.md` et `ATLAS-FOUNDATION-REVIEW-01-NEGATIVE-TESTS.md`.

Ce registre reprend le briefing de direction ; les statuts « à vérifier » ne sont pas des défauts confirmés par la fondation 01. UX-002 et UX-004 sont inscrites à la demande de la direction technique sans description détaillée dans la mission ACADEMY CORE 01.
