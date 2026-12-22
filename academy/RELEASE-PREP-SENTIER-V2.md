# Dossier de préparation release — Sentier V2 (candidat final intégration 05)

Ce dossier est préparatoire uniquement : **aucune fusion, aucun tag, aucune publication, aucun déploiement n'est réalisé**. Le SHA final candidat exact est consigné dans `SENTIER-V2-INTEGRATION-05-REPORT.md`, les logs `SENTIER-V2-INTEGRATION-05-logs/` et la PR #55.

## 1. Ascendance réelle (vérifiée via GitHub API et Git local, 2026-12-22)

| PR | État | Base réelle | Tête réelle | Commits | Fichiers / +/- | Mergeable |
|---|---|---|---|---|---|---|
| **#52** | ouverte, brouillon | `academy/checkpoint-qa` (`e96fda55d79c4b41de68b8067cc2713c630588b5`, QA6) | `academy/atlas-foundation` (`6d1150c86b6034b65b516ac5de0915f1f40ed7c9`) | 11 | 47 / +18590 −126 | clean |
| **#53** | ouverte, brouillon | `academy/atlas-foundation` (`6d1150c8…`) | `academy/atlas-js-isolation-poc` (`c97517167f7d510cb50532b6ffad06a05dfb6622`) | 3 | 35 / +6944 −0 | clean |
| **#54** | ouverte, brouillon | `academy/atlas-foundation` (`6d1150c8…`) | `academy/atlas-js-integration` (`bcea043ee58badbbc552835086c55eff9bffb31d`) | 15 | 82 / +24622 −129 | clean |
| **#55** | ouverte, brouillon | `academy/atlas-js-integration` (`bcea043e…`) | `academy/sentier-v2` (SHA final rapport) | 12 (après ce commit) | mis à jour par PR | clean attendu |

- `academy/checkpoint-qa` locale pointe encore `9a35e2e3…` (ancien état), alors que `origin/academy/checkpoint-qa` et la base PR #52 pointent `e96fda55…` (QA6). La consolidation doit utiliser les refs distantes/PR, pas la branche locale obsolète.
- `academy/atlas-foundation` (`6d1150c8…`) est descendante de QA6 `e96fda55…` (11 commits uniques : fondation, persistance, backup global v2, passeport, Module 1, Revue 01).
- `academy/atlas-js-integration` (`bcea043e…`) est descendante de `6d1150c8…` (15 commits) et **contient déjà** les 3 commits de `academy/atlas-js-isolation-poc` (`c9751716…`) : `git merge-base --is-ancestor c975171 bcea043` vrai, `git rev-list --count c975171..bcea043` = 12.
- `academy/sentier-v2` est descendante de `bcea043e…` (12 commits après intégration 05 : Lot 1 identité, Lot 2 navigation, revue 01 Lot 2, SNT-NAV-006, Lot 3, revue 01 Lot 3, SNT-WS-006, Lot 4, revue 01 Lot 4, intégration 05).
- La chaîne de dépendances réelle est donc : **QA6 `e96fda55` → foundation `6d1150c8` → integration `bcea043e` → sentier `HEAD`**, avec la branche `isolation-poc` (`c9751716`) déjà incluse dans `integration`.

## 2. Ordre de consolidation proposé (soumis à approbation)

1. **PR #55 (`academy/sentier-v2` → `academy/atlas-js-integration`)** en premier : elle applique Sentier V2 sur la tête d'intégration `bcea043e…` ; après fusion, `academy/atlas-js-integration` contient `HEAD` candidat.
2. **PR #53 (`academy/atlas-js-isolation-poc` → `academy/atlas-foundation`)** : déjà incluse dans #54, mais la fusionner explicitement d'abord conserve l'historique de la mission et évite une PR orpheline ; contrôle `git merge-base --is-ancestor`.
3. **PR #54 (`academy/atlas-js-integration` → `academy/atlas-foundation`)** : sa tête contient désormais #53 + #55 ; la fusion dans foundation apporte tout ATLAS JS + Sentier V2.
4. **PR #52 (`academy/atlas-foundation` → `academy/checkpoint-qa`)** en dernier : foundation contient alors ATLAS + JS + Sentier ; la fusion dans QA6/base de release doit être re-testée et validée par la direction technique.
5. Ne jamais fusionner #54 avant #55 sans prévoir une PR de consolidation supplémentaire `academy/atlas-js-integration`/`academy/sentier-v2` → `academy/atlas-foundation` ; ne pas réutiliser la branche locale `academy/checkpoint-qa` obsolète.

Chaque étape doit être précédée d'un `git merge-base --is-ancestor`, d'un contrôle des diffs et d'une CI au SHA de fusion ; aucune fusion automatique.

## 3. Migrations et compatibilité

- **Aucune migration destructive ou nouvelle** : Finance `localStorage` (`skilltrail.academy.finance.v3`, anciennes v1/v2 lisibles/migrées en mémoire), Python IndexedDB format 2 (`skilltrail-python`) avec migration legacy Format 1 déjà vérifiée, ATLAS document `skilltrail.atlas` v2 / section JavaScript v1 (migration additive v1→v2), sauvegardes natives Finance v1, Python v1/v2, ATLAS v1/v2 et globales v1/v2 inchangées.
- **Préférences** : historiques `skilltrail.academy.prefs.theme` (light/dark uniquement) et `pyeditor` inchangées ; clés additives `skilltrail.academy.device.*` locales, hors sauvegardes. Un import historique Light/Dark n'efface pas un mode System local. Les métadonnées `lastExport` ajoutent `quality`/`confirmed` de façon additive ; les anciennes dates seules restent visibles avec complétude **inconnue** et ne sont jamais promues.
- **Formats de sauvegarde** : aucun changement de schéma, de limites UTF-8 ni de journal ; les sauvegardes historiques restent lisibles/importables, les exports dégradés restent possibles pour récupération mais ne sont pas présentés comme complets.

## 4. Risques de régression et rollback

- **Risques principaux :** régressions du shell/UI partagé lors de la fusion des 4 branches (conflits dans `academy/academy.mjs`, `academy.css`, `index.html`, tests), ordre #55/#54, état de la branche locale `academy/checkpoint-qa` obsolète, timeouts CI de 15 min sur les tests navigateur (workflow inchangé, ré-exécution du même run autorisée), et limites de recette humaine/lecteur d'écran.
- **Stratégie :** fusionner dans l'ordre ci-dessus avec CI exacte après chaque fusion ; en cas d'échec ou de régression, ne pas réécrire l'historique partagé, revenir au SHA de base de la PR concernée (`e96fda55`, `6d1150c8`, `bcea043e`, `e1ccddf`/candidat) via revert/PR inverse, jamais de force push ; conserver les sauvegardes/backups historiques et les données navigateur intactes. Rollback fonctionnel local : supprimer les clés `skilltrail.academy.device.*` restaure les préférences/comportements historiques sans migration pédagogique.
- **QA6 et Personal Alpha :** QA6 (`e96fda55`, tag `academy-qa/deploy-2026-12-18-qa6`, P6 `855d41b5…`) reste le point de référence déployé ; aucune modification Cloudflare, packaging QA6, workflow de déploiement ou Personal Alpha dans cette mission. Ne pas déclencher `academy-qa-deploy` sans approbation de la direction technique.

## 5. Étapes d'une future QA (soumises à autorisation)

1. Revue indépendante du candidat final, vérification des 4 PR/ascendance, CI complète verte au SHA final.
2. Autorisation explicite de fusion ; appliquer l'ordre proposé, vérifier CI après chaque fusion, sans toucher à QA6 ni Personal Alpha.
3. Construire un candidat QA séparé (packaging hors périmètre de cette mission) sur une origine loopback/QA dédiée ; vérifier CSP, origines Runner, contrats, reprise et sauvegardes.
4. Recette fonctionnelle humaine : parcours premier utilisateur, mission/recommandations, Python, tableur Finance, ATLAS HTML/CSS et JS, sauvegardes/restauration/journal, recherche, Backup, Settings ; vérifier absence d'accès indirect ATLAS/JS hors gates.
5. Recette visuelle ciblée sur la référence gelée (SHA-256 archive `07043f0499a132c44c987a294b9ed1b2972fa09cfc70e777a796640ed718d145`) : thèmes clair/sombre, navigation desktop/mobile, 320/390 px, zoom 200 %, focus/contrastes, workspaces, recherche, Backup, Settings.
6. Recette humaine SNT-16 avec un vrai débutant et test lecteur d'écran réel (CP-006) restent à planifier ; Safari/mobile physiques restent à tester séparément.
7. Après validation indépendante seulement : autorisation de tag/déploiement/publication éventuelle ; aucune publication n'est incluse dans cette mission.

## 6. Critères restant à vérifier indépendamment

- **SNT-16 — vrai débutant :** non testé (aucun utilisateur réel).
- **CP-006 — lecteur d'écran réel (NVDA/VoiceOver) :** non testé ; seuls les rôles ARIA, labels, focus, annonces et contrastes calculés sont couverts.
- **Safari physique / Firefox physique / mobile physique :** non testés ; Playwright WebKit/Firefox/Chromium uniquement.
- **Recette hébergée QA6/Personal Alpha :** non rejouée dans cette mission ; QA6 reste intacte, aucun déploiement.
