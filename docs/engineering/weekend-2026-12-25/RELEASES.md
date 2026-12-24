# PUBLICATIONS

## QA9 — préparée, NON déployée
- **Contenu :** QA8 + ATLAS Module 4 (formulaires et applications interactives).
- **Produit épinglé :** `478d2dc2bad8dc6f53c68db2d86b2a2d9bac0f61`.
- **Rollback vers QA8 :** Academy seule ; le Runner JavaScript QA9 sert aussi QA8. Les données du Module 4 restent sur l'appareil.

## QA8 — préparée, NON déployée
- **Contenu :** QA7 + passeport JavaScript Module 2 (#57) + Module 3 DOM @5 (#58) + ATLAS-HOST-01.
- **Produit épinglé :** `4036c4ce20ed7f1e250c42691ab392e851ef34da`.
- **Workers :** `skilltrail-qa-runner`, `skilltrail-qa-js-runner` (nouveau), puis `skilltrail-qa`.
- **Source :** `ce8763e31a278189095f548ee18aea091aed3c65` (PR #59 fusionnée, CI verte).
- **Reste à faire :** tag (refusé à la session, à créer par Théo), approbation de Théo dans l'environnement `academy-qa`, contrôles externes.

### Rollback vers QA7
1. Tag `academy-qa/rollback-academy-<version QA7>` et approbation. Le Runner Python peut rester en QA8 (ses fichiers n'ont pas changé, hors SHA de source).
2. Le Worker du Runner JavaScript peut rester en place : QA7 ne l'utilise pas.
3. Données : QA7 n'affiche pas ATLAS mais ne supprime pas la base `skilltrail-atlas`. Une sauvegarde globale v2 contenant ATLAS ne s'importe pas dans QA7 ; elle redevient importable dès le retour en QA8.
