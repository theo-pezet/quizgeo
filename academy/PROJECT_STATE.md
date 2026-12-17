# Skilltrail Academy — état courant

- **Dernière mise à jour :** 2026-12-17 (ACADEMY CORE 01)
- **Base de la mission :** `academy/checkpoint-qa` @ `9a35e2e3c68795b665dd15882f01736428efb6b5`
- **Branche de développement :** `academy/core` (créée depuis cette base, poussée uniquement sur cette branche)

Ce document est la synthèse courante. Les détails chronologiques restent dans `HANDOFF.md` ; les procédures spécialisées dans les documents cités en fin de page.

## Branches et déploiement

- `main` : application mobile et contenu historique ; aucune modification Academy n'y est fusionnée.
- `academy/checkpoint-qa` (`9a35e2e…`) contient la chaîne consolidée et le journal de déploiement QA4 : produit P4 `011d770ee7ea62d0e789ff08e8c7466b6960a7c4` (`academy/consolidation`), packaging `0f930d0f8c1e411bb4a7e4c996a462fc41c38135` (`academy/qa4-packaging`), commit source `8c3be697dfac7302d194e922322eafa7b5129949` (PR #43 et #44 fusionnées), puis commit de journal `9a35e2e…`.
- **Version QA réellement déployée : QA4**, tag `academy-qa/deploy-2026-12-17-qa4` sur `8c3be697…` ; versions Workers et contrôles dans `DEPLOY-QA.md`. Recette indépendante : 39 PASS, 0 FAIL, 1 BLOCKED (second profil hébergé), acceptée avec réserves par la direction technique.
- Le déploiement QA reste distinct du produit : Cloudflare Access protège `skilltrail-qa.theo-pezet.fr`, le Runner Python est sur une origine séparée, et `verify-qa.py` épingle le produit P4 (`011d770…`) avec liste `qa-fixes.json` vide. Toute nouvelle évolution de packaging exige une autorisation distincte.
- `academy/core` porte la mission ACADEMY CORE 01 (contrat commun des laboratoires, découplage progressif, stratégie de stockage, UX-001) ; aucune fusion dans QA et aucun déploiement.
- Personal Alpha (`skilltrail.theo-pezet.fr`) n'est configuré ni déployé par ce dépôt.

## Laboratoires et modules

- **Finance & Analytics** : v1 clôturée pour usage alpha personnel (`FINANCE-LAB-V1.md`) ; 9 chapitres, 73 leçons, 3 missions ; workspace CAC historique ; preuves et politique `evidence.mjs` v2, passeport Finance séparé.
- **FORGE — Python Workspace** : modules 0 à 5 présents (module 3 scindé standard library / pandas) ; modules 6 et 7 et projets 5 à 7 restent à construire (`ROADMAP.md`, `PYTHON-CURRICULUM.md`). Projets 1 à 4 implémentés : UTM Cleaner, Campaign Performance Report, A/B Test Re-analysis, Weekly Report Automation.
- **Passeport Python** : politique `python@2`, `python@1` conservée pour relecture ; référentiels d'évaluation figés par exercice et version (`python/referentials.mjs`, `evaluationRef` sur les nouvelles tentatives, références inconnues signalées sans être comptées) ; preuves Finance et Python jamais fusionnées.
- **Autres laboratoires** (ATLAS, NEURAL, SEO/GEO, Paid Acquisition, Marketing Strategy, CMO Leadership) : entrées planifiées, métadonnées seules, aucun contenu ni activité.
- **Contrat commun (CP-012, `academy/core`)** : `academy/labs.mjs` définit `defineLab`/`createLabRegistry` (contrat léger, pas de plugins distants) ; `academy/labs-finance.mjs` et `academy/labs-python.mjs` intègrent les deux laboratoires existants ; `academy/ui-kit.mjs` extrait les primitives d'interface du shell ; `academy.mjs` résout pages, actions, événements, formulaires, passeport et bannières de révision via le registre. Détail dans `LABS.md`.
- **Stockage / sauvegardes (CP-013)** : Finance `localStorage` (`skilltrail.academy.finance.v3` + legacy v1/v2), Python IndexedDB (`skilltrail-python`), préférences séparées, moteurs non fusionnés ; sauvegardes natives Finance `skilltrail.academy.backup` v1 et Python `skilltrail.python.backup` v1/v2 ; sauvegarde globale `skilltrail.academy.global-backup` v1 via la page **Backup** (aperçu, fusion idempotente, journal lié au SHA-256, reprise). Les descripteurs `backup` des laboratoires sont validés par `validateBackupAdapter` et exposés par `registry.backupAdapters()` ; le format global v1 reste inchangé. Stratégie future (v2 additive) dans `LABS.md`.

## Anomalies et limites de validation

- **QA :** QA-001 à QA-004 résolues (voir `DEPLOY-QA.md`). QA4 déployée et acceptée avec réserves après recette indépendante (restauration dans un second profil hébergé BLOCKED, couverte en contexte isolé sur la source exacte S avec l'export hébergé).
- **Corrigées sur `academy/consolidation` / QA4 :** CP-002, CP-003, CP-005, CP-008, CP-015, DR-001, DR-002, DR-003, CP-011/CP-012/CP-013 (première version sur `academy/core`), UX-001 (libellés d'activités restaurées distincts sur `academy/core`).
- **Ouvertes ou à traiter :** CP-001 (verrou Firefox), CP-004 (généralisation), CP-006 (lecteur d'écran CodeMirror), CP-007 (confirmation de sauvegarde en défaillance), CP-009 (frontières du Runner), CP-010 (précision numérique), CP-014 (test multifichier intermittent) ; UX-002 et UX-004 (observations ergonomiques QA4 enregistrées, aucune refonte graphique lancée) ; UX-003 (proposition d'identification de version chargée dans `UX-003-VERSION-PROPOSAL.md`, en attente d'autorisation packaging). Voir `QA.md`.
- **Limites :** validation locale Windows/Chromium et CI Linux ; Firefox/WebKit/mobiles non validés par la recette hébergée QA4. Le workspace CAC historique et les panneaux de sauvegarde natifs Finance restent des ports shell temporaires. Le format global v1 reste limité aux sections Finance/Python/Préférences ; un futur laboratoire avec données nécessitera un format v2 additif approuvé.

## Prochaines priorités

1. Revue indépendante de la branche `academy/core` et de son contrat de laboratoires (CP-011/012/013, UX-001).
2. Poursuite de FORGE (modules 6–7, projets 5–7) selon la feuille de route.
3. Décider UX-003 et, si autorisé, évolution de packaging distincte pour exposer la version chargée.
4. Préparer ATLAS et NEURAL sur le contrat commun, sans développement prématuré.
5. Vérifications complémentaires restantes : CP-001, CP-004, CP-006, CP-007, CP-009, CP-010, CP-014, UX-002, UX-004.

## Références

- `AGENTS.md` : règles communes Academy.
- `QA.md` : stratégie de tests, commandes, registre des anomalies.
- `DECISIONS.md` : décisions architecturales et techniques.
- `HANDOFF.md` : historique détaillé jusqu'à Forge tranche 5 (et notes QA dans `DEPLOY-QA.md`).
- `ROADMAP.md`, `content/PROGRAM.md`, `FINANCE-LAB-V1.md` : produit et contenus Finance.
- `PYTHON-WORKSPACE.md`, `PYTHON-CURRICULUM.md`, `TESTING-PYTHON.md`, `python/PROTOCOL.md`, `python/STORAGE.md` : FORGE et Runner.
- `LABS.md` : contrat commun des laboratoires, registre, intégration Finance/Python, stratégie de stockage et sauvegarde.
- `BACKUP.md` : formats Finance/Python/global, limites, aperçu, fusion, journal et contrat de récupération.
- `UX-003-VERSION-PROPOSAL.md` : proposition d'identification de la version applicative chargée.
- `DEPLOY-QA.md` : procédure de déploiement QA, rollback, journal de release.
- `curriculum/README.md` : carte commune mobile ↔ Academy et politique de dérive.
