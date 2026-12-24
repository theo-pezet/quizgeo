# DÉCISIONS

## D-001 — Fusionner #57 puis #58 par commits de fusion
- **Problème :** deux PR empilées, non fusionnées, base de tout le travail ATLAS JavaScript.
- **Options :** squash ; rebase ; commits de fusion.
- **Décision :** commits de fusion, dans l'ordre, après vérification des SHA, de l'ascendance et de la CI.
- **Justification :** les SHA cités par les rapports et par le packaging restent des ancêtres ; aucune histoire réécrite.
- **Risque :** historique plus long. **Réversibilité :** `git revert -m 1` de chaque fusion.

## D-002 — Publier ATLAS (Modules 0–3) avant d'écrire le Module 4
- **Problème :** tout ATLAS n'existait qu'en local (`?atlas=1` sur loopback). Le propriétaire ne pouvait ni le voir ni le tester.
- **Options :** Module 4 d'abord ; publication d'abord.
- **Décision :** publication d'abord (ATLAS-HOST-01 → QA8).
- **Justification :** valeur visible immédiatement, et la chaîne d'hébergement est validée sur un produit déjà testé.
- **Risque :** erreurs d'intégration hébergée ; réduit par un test navigateur du vrai bundle. **Réversibilité :** rollback QA7 (voir RELEASES.md).

## D-003 — Un troisième Worker, distinct, pour le Runner JavaScript
- **Problème :** le Runner JavaScript exige `'wasm-unsafe-eval'` et exécute du code apprenant. Il lui faut une origine isolée.
- **Options :** même origine qu'Academy (refusé : casse l'isolation) ; même origine que le Runner Python (mélange deux frontières de confiance et leurs caches) ; Worker séparé.
- **Décision :** Worker statique `skilltrail-qa-js-runner` sur workers.dev, gratuit, sans code serveur ni liaison.
- **Implication à connaître :** ses fichiers statiques sont **publics**, comme ceux du Runner Python (moteur QuickJS et code du Runner, aucune donnée personnelle). Academy reste derrière Access. `frame-ancestors` limite l'intégration à Academy QA ; ce n'est pas une authentification.
- **Réversibilité :** supprimer le Worker et republier Academy sans descripteur hébergé.

## D-004 — Activation hébergée par descripteur généré, pas par paramètre d'URL
- **Problème :** activer ATLAS en ligne sans ouvrir une porte utilisable sur d'autres origines.
- **Décision :** `academy/atlas/hosted.mjs` vaut `null` dans le dépôt ; seul `build-qa.py` écrit les deux origines exactes. L'activation exige l'origine https exacte.
- **Justification :** les tests historiques « désactivé hors loopback » restent valides sans modification, et `verify-qa.py` compare l'octet exact.
- **Limite :** ce n'est pas une frontière de sécurité ; l'accès est protégé par Cloudflare Access.

## D-005 — Tester le vrai bundle dans un navigateur avant publication
- **Décision :** `academy/deploy/test_qa_hosted_browser.py` sert `qa-dist` sur trois origines TLS locales avec leurs `_headers` exacts. Ajouté à la CI « Academy QA package », désormais lancée aussi sur les PR (sans secret ni déploiement).
- **Limite :** ne vérifie ni Access, ni la propagation Cloudflare ; `check-qa-live.py` s'en charge après déploiement.
