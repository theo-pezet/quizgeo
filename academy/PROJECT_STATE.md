# Skilltrail Academy — état courant

**Dernière mise à jour :** 2026-12-17 (fondation OpenCode 02 + consolidation data recovery 01)

**Base documentée :** `academy/checkpoint-qa` @ `ff1983778734e5f15f47d6b1136bc64016e2fa6d`

Ce document est la synthèse courante. Les détails chronologiques restent dans `HANDOFF.md` ; les procédures spécialisées dans les documents cités en fin de page.

## Branches et déploiement

- `main` : application mobile et contenu historique ; aucune modification Academy n'y est fusionnée.
- Chaîne Academy non fusionnée : `academy/finance-lab` → `academy/bedrock` → `academy/summit` → `academy/forge` (`8841fcae09de8e4b94e6624d9a01b66589eb21e9`, PR #42 ouverte).
- `academy/checkpoint-qa` (`ff198377…`) = Forge `8841fca` + 10 commits : outillage QA, corrections QA-001 à QA-004, journal QA3. Elle n'est fusionnée dans aucune autre branche.
- Branche de développement de la mission en cours : `academy/consolidation`, créée localement depuis `ff198377…` ; aucun push.
- **Version QA réellement déployée (QA3) :** tag `academy-qa/deploy-2026-12-16-qa3` sur le commit source `1ec7768d` (produit = Forge `8841fca` + QA-001…004 listées dans `academy/deploy/qa-fixes.json`). Le commit `ff198377` ajoute seulement le journal de release après le déploiement. Identifiants Cloudflare de version : voir `academy/DEPLOY-QA.md`.
- Le déploiement QA est distinct du produit : `academy/checkpoint-qa` porte l'outillage et les corrections QA ; `academy/forge` reste la base produit auditée. `verify-qa.py` refuse toute différence hors corrections QA autorisées ; toute nouvelle correction produit exigera un arbitrage de la direction technique sur la base auditée.
- Personal Alpha (`skilltrail.theo-pezet.fr`) n'est configuré ni déployé par ce dépôt. Aucune ouverture sans validation de la récupération des données.

## Laboratoires et modules

- **Finance & Marketing Analytics** : v1 clôturée pour usage alpha personnel (`FINANCE-LAB-V1.md`) ; 9 chapitres, 73 leçons, 3 missions. Preuves et politique dans `evidence.mjs` (v2), passeport Finance séparé.
- **FORGE — Python Workspace** : modules 0 à 5 présents (module 3 scindé standard library / pandas) ; modules 6 et 7 et projets 5 à 7 restent à construire (`ROADMAP.md`, `PYTHON-CURRICULUM.md`). Projets 1 à 4 implémentés : UTM Cleaner, Campaign Performance Report, A/B Test Re-analysis, Weekly Report Automation.
- **Passeport Python** : politique `python@2`, `python@1` conservée pour relecture ; référentiels d'évaluation figés par exercice et version (`python/referentials.mjs`, `evaluationRef` sur les nouvelles tentatives, références inconnues signalées sans être comptées) ; preuves Finance et Python jamais fusionnées.
- **Autres laboratoires** (ATLAS, NEURAL, SEO/GEO, Paid Acquisition, Marketing Strategy, CMO Leadership) : planifiés, non implémentés.
- **Sauvegardes** : Finance `skilltrail.academy.backup` v1 (préférence de thème incluse) ; Python `skilltrail.python.backup` v2 (v1 acceptée) ; sauvegarde globale `skilltrail.academy.global-backup` v1 via la page **Backup** (enveloppe Finance + Python + préférences, aperçu, fusion idempotente, journal de reprise). Contrat complet et limites dans `BACKUP.md`.

## Anomalies et limites de validation

- **Résolues sur QA :** QA-001 (cache Service Worker / redirection du Runner), QA-002 (reprise d'écriture entre onglets), QA-003 (catalogue des missions), QA-004 (messages d'état et confirmation d'écriture). Détail dans `DEPLOY-QA.md`.
- **Corrigées sur `academy/consolidation` (en attente de revue indépendante) :** CP-003 (référentiels d'évaluation figés + manifeste SHA-256 append-only), CP-005 (`py5.periods` v2 : `month_to_date` vaut `None` le 1er du mois), CP-002 (relative lift `None`/`null` à taux de contrôle nul, z-test non applicable à variance groupée nulle, entrées invalides refusées ; Python et JavaScript), CP-015 (benchmark scientifique réellement vert : lecture UTF-8, import file URI, sortie UTF-8), DR-001 (sauvegarde globale et page Backup), DR-002 (restauration native Finance/Python démontrée en profils isolés, y compris préférence de thème), CP-008 (échecs quota/IndexedDB/journal, import partiel et reprise testés), DR-003 (journal lié à l'empreinte SHA-256 du fichier sélectionné, autre fichier refusé sans remplacement, abandon explicite sans suppression des données importées, journaux antérieurs compatibles, fermeture réelle de page testée).
- **Ouvertes ou à traiter :** CP-001 (verrou Firefox), CP-004 (généralisation), CP-006 (lecteur d'écran CodeMirror), CP-007 (confirmation de sauvegarde en défaillance), CP-009 (frontières du Runner), CP-010 (précision numérique), CP-011 à CP-013 (découplage, contrat des laboratoires, persistance), CP-014 (test multifichier intermittent). Voir `QA.md`.
- **Limites :** validation QA3 documentée sur Chrome ordinateur ; Firefox/Safari/mobiles non validés par cette recette. Restauration complète dans un profil vierge et double import non démontrés au niveau produit. Les contrôles hébergés ne sont pas rejoués localement.

## Prochaines priorités

1. Revue indépendante des corrections CP-002, CP-003, CP-005, DR-001, DR-002, CP-008 et CP-015 sur `academy/consolidation` (aucun push ni fusion en l'état).
2. Validation complète sur Linux (CI) et sur l'environnement hébergé ; les tests locaux de cette mission sont Windows/Chromium.
3. Consolidation progressive des contrats de laboratoires et de persistance (CP-011 à CP-013), sans réécriture prématurée.
4. Poursuite de FORGE (modules 6–7, projets 5–7) selon la feuille de route.
5. Vérifications complémentaires restantes : CP-001, CP-004, CP-006, CP-007, CP-009, CP-010, CP-014.

## Références

- `AGENTS.md` : règles communes Academy.
- `QA.md` : stratégie de tests, commandes, registre des anomalies.
- `DECISIONS.md` : décisions architecturales et techniques.
- `HANDOFF.md` : historique détaillé jusqu'à Forge tranche 5 (et notes QA dans `DEPLOY-QA.md`).
- `ROADMAP.md`, `content/PROGRAM.md`, `FINANCE-LAB-V1.md` : produit et contenus Finance.
- `PYTHON-WORKSPACE.md`, `PYTHON-CURRICULUM.md`, `TESTING-PYTHON.md`, `python/PROTOCOL.md`, `python/STORAGE.md` : FORGE et Runner.
- `BACKUP.md` : formats Finance/Python/global, limites, aperçu, fusion, journal et contrat de récupération.
- `DEPLOY-QA.md` : procédure de déploiement QA, rollback, journal de release.
- `curriculum/README.md` : carte commune mobile ↔ Academy et politique de dérive.
