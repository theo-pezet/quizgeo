# PUBLICATIONS

## QA9 — EN LIGNE
- **Déployée :** 2026-12-24, 18:07 UTC, tag `academy-qa/deploy-2026-12-24-qa9` sur `d247bf75e773e8d5e12950b0244069484c9e2ac2`, créé et approuvé par Théo. [Run 51639980010](https://github.com/theo-pezet/quizgeo/actions/runs/51639980010) réussi, 43/43 contrôles externes.
- **Workers :** Academy `ba751ec6-672a-43c9-b715-cfd8d89e6e58` ; Runner Python `296b5bc7-372c-4bdf-82ea-6a02c7884cc7` ; Runner JavaScript `96c4880e-9c58-4b74-8186-eb08d48c43ef`.
- **NOT TESTED :** usage réel dans un navigateur derrière Cloudflare Access.
- **Contenu :** QA8 + ATLAS Module 4 (formulaires et applications interactives).
- **Produit épinglé :** `478d2dc2bad8dc6f53c68db2d86b2a2d9bac0f61`.
- **Rollback :** QA8 n'a jamais été publiée ; revenir à QA7 (procédure ci-dessous). Les données ATLAS restent sur l'appareil.

## QA8 — jamais publiée, incluse dans QA9
- **Contenu :** QA7 + passeport JavaScript Module 2 (#57) + Module 3 DOM @5 (#58) + ATLAS-HOST-01.
- **Produit épinglé :** `4036c4ce20ed7f1e250c42691ab392e851ef34da`.
- **Workers :** `skilltrail-qa-runner`, `skilltrail-qa-js-runner` (nouveau), puis `skilltrail-qa`.
- **Source :** `ce8763e31a278189095f548ee18aea091aed3c65` (PR #59 fusionnée, CI verte).
- **Abandonnée au profit de QA9 (choix de Théo).** Étapes prévues : tag, approbation de Théo dans l'environnement `academy-qa`, contrôles externes.

### Rollback vers QA7
1. Tag `academy-qa/rollback-academy-<version QA7>` et approbation. Le Runner Python peut rester en QA8 (ses fichiers n'ont pas changé, hors SHA de source).
2. Le Worker du Runner JavaScript peut rester en place : QA7 ne l'utilise pas.
3. Données : QA7 n'affiche pas ATLAS mais ne supprime pas la base `skilltrail-atlas`. Une sauvegarde globale v2 contenant ATLAS ne s'importe pas dans QA7 ; elle redevient importable dès le retour en QA8.

## QA10 — prête, non publiée, remplacée par QA11

- **Commit à taguer :** `80f9b0b1dd1c1c367b6d643fa4e03571f84f6413` (branche figée `academy/qa10-ready`), produit P10 `18b8ff4`.
- **Contenu :** [PR 63](https://github.com/theo-pezet/quizgeo/pull/63), qui inclut les PR 61 et 62.
- **Vérifié :** CI verte sur Chromium, Firefox et WebKit ; contrôles négatifs du paquet ; simulation du site hébergé (6 tests).
- **Non testé :** Cloudflare réel, téléphone physique, lecteur d'écran, apprenant.
- **Publier :** [créer le tag](https://github.com/theo-pezet/quizgeo/releases/new?tag=academy-qa%2Fdeploy-2026-12-28-qa10&target=academy%2Fqa10-ready&title=Academy%20QA10&prerelease=1), puis [approuver](https://github.com/theo-pezet/quizgeo/actions/workflows/academy-qa-deploy.yml).
- **Retour arrière :** Academy seule vers QA9.

## QA11 — prête, non publiée, remplacée par QA12

- **Commit à taguer :** `8944d1b542e6b193768efd71fe4a0edc58684fd2` (branche figée `academy/qa11-ready`), produit P11 `697eaa888eba9358c9feebee1e712c2bc6d748c7`.
- **Contenu :** QA10 + parcours « Run Harbor & Pine », projet Python sur les commandes de la boutique, consignes en tête des projets, accueils plus courts, texte Finance récupérable, résultats du mois en tête dans « Run a quarter ». [PR 72](https://github.com/theo-pezet/quizgeo/pull/72), qui inclut les PR 64 à 71.
- **Vérifié :** CI verte sur Chromium, Firefox et WebKit ; contrôles négatifs du paquet ; simulation du site hébergé (6 tests).
- **Non testé :** Cloudflare réel, téléphone physique, lecteur d'écran, apprenant.
- **Publier :** [créer le tag](https://github.com/theo-pezet/quizgeo/releases/new?tag=academy-qa%2Fdeploy-2026-12-28-qa11&target=academy%2Fqa11-ready&title=Academy%20QA11&prerelease=1), puis [approuver](https://github.com/theo-pezet/quizgeo/actions/workflows/academy-qa-deploy.yml).
- **Retour arrière :** vers QA9, la dernière version en ligne.

## QA12 — ancien candidat, liens de publication obsolètes

- **Commit à taguer :** `12b7091c4f3fc0732c19d143309beef45c4b6210` (branche figée `academy/qa12-ready`), produit P12 `9b69ed2751a10bc7f59aa49ced7ac2ec1f878298`.
- **Contenu :** QA11 + ATLAS Modules 1B, 2B et 7 à 12 (dont Git), module SQL, premiers pas avec le texte, les tests, pandas, NumPy, les graphiques, les statistiques, les dates, les plans de construction, l’historique du code, la Bibliothèque « Python », « Web » et « Compare », le web, un premier modèle et l’usage d’un modèle de langage, quatre leçons de tableur sur les tableaux (SUMIF, XLOOKUP, contrôles, rapport), touches de code sur téléphone, première leçon courte HTML/CSS, erreurs JavaScript et Python expliquées, page Learn cliquable, passeport et listes plus courts, exercices à refaire après une semaine, historique HTML/CSS, page Backup simplifiée, correction D-035, leçon visible avant de coder (ATLAS et Python), listes Finance et page Settings pour téléphone. Partir de zéro en Python, JavaScript, SQL, tableur et HTML, recherche par autres noms, suite proposée à la fin de chaque module. Finance : l’erreur de calcul est nommée, la correction mène à la suite. [PR 232](https://github.com/theo-pezet/quizgeo/pull/232), qui inclut les PR 73 à 231 ; missions « The SEO plan », « Did the work pay? », assistant IA et clients silencieux, « The Monday report », rapport de recherche en Python, titre et description d’une page.
- **Vérifié :** CI verte sur Chromium, Firefox et WebKit ; contrôles négatifs du paquet ; simulation du site hébergé (6 tests).
- **Non testé :** Cloudflare réel, téléphone physique, lecteur d'écran, apprenant.
- **Publication répétée à blanc le 27 décembre (15 h 15 UTC)**, depuis un clone neuf de `academy/qa12-ready` au commit `4b1f6df` : nom du tag reconnu, commit bien sur la branche d'intégration, outil installé, paquets construits et vérifiés, puis `wrangler deploy --dry-run` accepté pour les trois sites. Rien n'a été envoyé. Restent propres au vrai jour : le jeton Cloudflare, l'approbation, la propagation (les contrôles réessaient pendant 4 minutes).
- **Anciens liens de publication QA12 : obsolètes — ne pas réutiliser** (ancien candidat `academy/qa12-ready`, ancien tag `academy-qa/deploy-2026-12-28-qa12`). Voir le candidat final ci-dessous.
- **Retour arrière :** vers QA9, la dernière version en ligne. Essayé en local dans un même navigateur Chromium, QA9 → QA12 → QA9 → QA12 : brouillons et résultats ATLAS identiques à chaque ouverture, y compris ceux des modules que QA9 ne connaît pas. **Limite en Finance :** si un exercice créé après QA9 est ouvert au moment du retour, QA9 ne lit plus la sauvegarde Finance. Il affiche un avertissement, n'enregistre plus en Finance et ne modifie rien. Tout revient dès le retour en QA12 (essayé). Ne pas cliquer sur « set aside » dans QA9. À partir de QA12, une version ancienne met cet exercice de côté au lieu de bloquer (D-065). Rejoué le 27 décembre à midi (UTC) avec le code du jour : même résultat, travail Python et SQL compris.

## QA12 FINAL — candidat final prêt à publier (non publié, aucun tag créé)

- **Produit final :** `42e421644c2c4355c4ed51a7def45840d743d5fe` (QA12 + fixes finaux indépendants : provenance d'assistance `forms` v2, champs nombre conformes HTML, récupération des générations Worker du Runner Python et cache Service Worker `v5`, couverture WebKit restaurée).
- **Branche de packaging finale :** `academy/qa12-packaging-final`. Branche de produit / correction : `academy/qa12-final-fix-01`.
- **Contenu :** tous les contenus QA12 déjà validés, plus les correctifs finaux validés indépendamment. Aucun nouveau contenu pédagogique, aucune nouvelle dépendance, aucun changement mobile/Cloudflare/Personal Alpha.
- **Vérifications :** `build-qa.py`, `verify-qa.py`, tests négatifs `academy/deploy/test_qa_packaging.py`, simulation du site hébergé `academy/deploy/test_qa_hosted_browser.py` (Chromium/Firefox/WebKit selon CI/local), CI complète au SHA de packaging final ; voir le rapport de préparation de release.
- **Publier (après autorisation explicite seulement) :** [créer le tag du nouveau candidat](https://github.com/theo-pezet/quizgeo/releases/new?tag=academy-qa%2Fdeploy-2026-12-28-qa12-final&target=academy%2Fqa12-packaging-final&title=Academy%20QA12%20final&prerelease=1), puis [approuver le déploiement](https://github.com/theo-pezet/quizgeo/actions/workflows/academy-qa-deploy.yml). Ces liens correspondent exclusivement au nouveau candidat ; l'ancien tag QA12 et l'ancienne branche `academy/qa12-ready` ne doivent pas être utilisés.
- **Rollback QA9 :** revenir aux versions Worker QA9 (Academy, Python Runner, JavaScript Runner ensemble). QA9 ne détruit ni n'écrase les données `forms` v2 : il refuse explicitement la section ATLAS écrite par une version plus récente et la laisse intacte ; les sauvegardes v1 restent lisibles. Conserver le fichier de sauvegarde d'origine ; au retour sur QA12 final, les données sont relues normalement.
