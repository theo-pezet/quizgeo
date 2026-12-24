# PUBLICATIONS

## QA8 — préparée, NON déployée
- **Contenu :** QA7 + passeport JavaScript Module 2 (#57) + Module 3 DOM @5 (#58) + ATLAS-HOST-01.
- **Produit épinglé :** `4036c4ce20ed7f1e250c42691ab392e851ef34da`.
- **Workers :** `skilltrail-qa-runner`, `skilltrail-qa-js-runner` (nouveau), puis `skilltrail-qa`.
- **Reste à faire :** fusion, tag, approbation de Théo dans l'environnement `academy-qa`, contrôles externes.

### Rollback vers QA7
1. Tag `academy-qa/rollback-academy-<version QA7>` et approbation. Le Runner Python peut rester en QA8 (ses fichiers n'ont pas changé, hors SHA de source).
2. Le Worker du Runner JavaScript peut rester en place : QA7 ne l'utilise pas.
3. Données : QA7 n'affiche pas ATLAS mais ne supprime pas la base `skilltrail-atlas`. Une sauvegarde globale v2 contenant ATLAS ne s'importe pas dans QA7 ; elle redevient importable dès le retour en QA8.
