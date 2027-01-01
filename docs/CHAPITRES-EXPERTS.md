# Écrire les chapitres experts : consignes de travail

À lire en entier avant de toucher au contenu. Réponses au propriétaire en français simple, tutoiement. L'app et son contenu sont en anglais, les commentaires du code en français.

## Règles sans exception

- **Publier** (`main`, mise à jour du téléphone) seulement si le propriétaire écrit « Publie » pour ce travail. Sinon, on sauvegarde sur la branche de travail.
- Ne jamais changer la clé d'un exercice publié (`<unité>:x:<n>`, selon sa position) : le texte peut changer, pas l'ordre ni le nombre. Ne pas renommer les unités ni les cartes. La progression enregistrée doit rester valable.
- Ne jamais modifier `src/game/data/*-keys-*.json`, `src/game/data/merged-cards-marketing.json` ni `android.package`.
- `src/game` garde 100 % de couverture. Ne pas affaiblir un test pour le faire passer.
- Ne jamais écrire, dans l'app ou les documents, que réussir un chapitre vaut des années d'expérience. Un quiz réussi n'est pas une compétence démontrée.
- Dire franchement ce qui n'a pas été vérifié. Ne pas étendre Academy (le SaaS, branches `academy/*`) pour suivre l'app.
- Le dépôt est public : rien de personnel, aucun secret.
- Une progression de plus de 500 000 caractères est rangée en morceaux (`src/lib/bigStorage.ts`) : les versions de l'app antérieures au 30 décembre 2026 ne savent pas la relire et repartiraient de zéro. Pour annuler une mise à jour, garder ce fichier.

## Où on en est (30 décembre 2026)

Publiés : 11 chapitres experts en marketing et leur pilote, 10 en IA, 10 en Python, 3 en CSS (`css-w4`), 2 en HTML (`html-w3`), 5 en JavaScript (`js-w4` : `js-deep-1`, `js-perf-1`, `js-state-1`, `js-arch-1` et `js-live-1`, les chapitres 6 à 10). Et 8 en sécurité (`secu-w4`), publiés le 1er janvier 2027.

**La série JavaScript est complète** : plus aucun chapitre prévu à écrire. Relue par ChatGPT le 28 décembre 2026 : 113 remarques vérifiées une par une, 2 écartées. Les chapitres `css-robust-1`, `css-system-1`, `html-access-1` et `html-forms-1` ont été relus le même jour : 69 remarques vérifiées, toutes retenues, parfois avec une autre rédaction. Une bonne réponse a changé (`css-system-1:x:23`, décision 2 : un pourcentage de code inutilisé ne donne pas le gain compressé). `css-debug-1` a été relu le 29 décembre 2026 : 27 remarques vérifiées, toutes retenues. Pour une carte `flex: 1` avec `border-box` et un padding, la norme donne une largeur que Chrome et Firefox ne donnent pas (227 et 280 px) : le cas 27 A utilise donc `content-box`. `css-debug-1`, `css-system-1` et `html-access-1` n'ont pas de script : corriger leur JSON dans `tools/units/web-expert/`, avec un retrait d'un espace. Monde « Expert JavaScript » (`js-w4`), sujet `js`, thème `js-pro`.

| Ordre | Chapitre | La décision à savoir prendre | Sujets principaux | Déjà dans l'app, à ne pas répéter |
|---|---|---|---|---|
| 6 | Comprendre JavaScript en profondeur | Pourquoi ce code s'exécute-t-il dans cet ordre ? | Files de tâches, prototypes, fuites de mémoire, nombres, dates, itérateurs, workers | Fonctions, closures simples, `async`, classes |
| 7 | Performance Web et expérience utilisateur | Quelle est la cause de la lenteur, et quand s'arrêter ? | Étapes de l'affichage, réactivité, taille du code, images, scripts extérieurs, cache, mesure en laboratoire ou chez les visiteurs | Définitions du LCP et du CLS, lazy loading, `async` et `defer` |
| 8 | État et données dans le navigateur | Où est la vraie valeur, et qui a le droit de la changer ? | Réponses dans le désordre, affichage anticipé, données périmées, conflits entre onglets, connexion instable, panne partielle, travail non sauvegardé | `useState`, `localStorage`, `AbortController` |
| 9 | Architecture des applications Web | Serveur, navigateur, ou un mélange des deux ? | Rendu, page visible mais pas encore active, framework, dépendance ou navigateur seul, découpage, frontières de TypeScript, stratégie de tests | Définitions de SSR et CSR, Next.js, Playwright |
| 10 | Faire vivre un site en production | Livrer, revenir en arrière, ou réécrire ? | Fichiers en cache et nouvelles versions, erreurs chez les visiteurs, mise en ligne progressive, anciennes versions encore ouvertes, données dans un ancien format, dépendances, vieux code, code écrit par une IA | CI/CD, logs, 301, semver |

Les chapitres 7 et 9 dépassent JavaScript : leur texte le dit. React et Next.js changent vite : nommer la version quand une réponse en dépend. La sécurité est rappelée dans les chapitres 8 et 10.

**Série publiée : la sécurité Web experte** (1er janvier 2027). Les 8 chapitres forment le monde `secu-w4`, thème `secu-pro`. Relecture : `sec-api-1` (29 remarques) et `sec-supply-1` (28 remarques) relus par ChatGPT, tout vérifié et suivi. Les 6 autres ont été relus en entier une seconde fois le 1er janvier 2027, dans une autre conversation mais toujours par Claude : 8 textes corrigés, aucune bonne réponse changée, toutes les mesures refaites. Aucun regard humain ni d'un autre outil. **Une version B ne doit jamais renvoyer à la version A** (« the same tool », « the previous one ») : l'élève peut ne voir que B. Un script par chapitre (`tools/authoring/sec_threat.py`, `sec_access.py`, `sec_login.py`, `sec_browser.py`, `sec_api.py`, `sec_supply.py`, `sec_cloud.py`, `sec_detect.py`), avec ses sources en tête, et l'outil commun `seclib.py`. Les réponses sur du code sont mesurées dans Chrome et Firefox, ou dans Node ; celles sur des journaux, des tableaux ou des réglages ne se mesurent pas : elles reposent sur les sources et le raisonnement.

**Faits datés à revoir** : certificats publics de 200 jours au plus (100 le 15 mars 2027, 47 le 15 mars 2029, `sec-cloud-1`) ; npm 12 et `pull_request_target` bloqué par défaut dans les dépôts publics depuis le 2 décembre 2026, jetons d'écriture npm limités à 90 jours, publication directe par jeton sans second facteur annoncée comme supprimée vers le 28 février 2027 (`sec-supply-1`) ; `setHTML` absent de certains navigateurs (`sec-browser-1`) ; sessions liées à l'appareil dans Chrome sous Windows (`sec-login-1`) ; 72 heures du RGPD, qu'une proposition européenne veut porter à 96, et délais du règlement CRA (`sec-detect-1`).

Ce que couvre chaque chapitre :

| Ordre | Unité | La décision à savoir prendre | Sujets principaux | Déjà dans l'app, à ne pas répéter |
|---|---|---|---|---|
| 1 | `sec-threat-1` Penser comme un attaquant | Où ce site va-t-il casser, et que protéger en premier ? | Modèle de menaces, frontières de confiance, chemins d'attaque, abus de fonctions normales, priorités, risque accepté | Définitions du risque, moindre privilège, surface d'attaque |
| 2 | `sec-access-1` Droits d'accès en profondeur | Qui peut vraiment lire cette donnée ? | Droits par objet et par champ, clients séparés, exports, tâches de fond, liens de partage, cache, tests des droits | IDOR, rôles, CSRF, CORS |
| 3 | `sec-login-1` Comptes attaqués | Bloquer, ralentir, ou laisser passer ? | Mots de passe volés, robots, récupération de compte, sessions volées, passkeys, erreurs OAuth, reconfirmation | Hachage, MFA, définitions de JWT et PKCE |
| 4 | `sec-browser-1` Le navigateur comme défense | Cette protection arrête-t-elle l'attaque, ou la cache-t-elle ? | CSP réelle et son déploiement, Trusted Types, isolation, cookies, `postMessage`, scripts extérieurs | XSS, nonces, attributs de cookie |
| 5 | `sec-api-1` API et logique métier | Cette requête est valide, mais est-elle normale ? | Extraction en masse, limites par compte, doubles paiements, webhooks, SSRF, GraphQL, envois de fichiers | Injection, SSRF et course critique au niveau de base |
| 6 | `sec-supply-1` Code, dépendances et déploiement | Peut-on faire confiance à ce qui part en ligne ? | Droits du pipeline, secrets, provenance, paquet piégé, tri des alertes, code écrit par une IA | SBOM, scripts d'installation, clés limitées |
| 7 | `sec-cloud-1` Hébergement, disponibilité et pannes | Attaque, panne ou succès ? | DDoS par couche, CDN et serveur d'origine, droits du cloud, sous-domaines abandonnés, coûts, sauvegardes attaquées | Ports, WAF, stockage public |
| 8 | `sec-detect-1` Détecter et répondre | Couper maintenant, ou observer encore ? | Journaux utiles, extraction de données, faux positifs, preuves, confinement, communication, autorités, retour en service | Plan de réponse, 72 heures du RGPD, 3-2-1 |

Contenu défensif : on apprend à repérer, corriger et tester **ses propres** sites ou ceux qu'on a l'autorisation écrite de tester. Pas de mode d'emploi contre un site réel. Tout code vulnérable s'exécute en local, avec sa correction mesurée. Sources : OWASP (Top 10, ASVS, API Security, Cheat Sheets, Testing Guide), MDN, normes, ANSSI et CNIL. Un incident réel n'est cité qu'avec une source officielle et une date ; sinon, le cas est inventé et le dit.

**Ensuite, seulement si le propriétaire le demande :** relectures de ChatGPT à appliquer, images dans les cas, badge d'expert en tout dernier.

## Le format d'un chapitre

- 20 cartes, 19 à 22 questions courtes en 2 versions, 6 cas longs en 2 versions de 3 décisions. Vingt sujets différents, choisis dans ce qu'un expert sait, sans répéter les cartes déjà présentes.
- Viser le diagnostic et la décision, pas le vocabulaire. Garder des cas dont la bonne réponse est « on ne peut pas encore conclure ».
- Bonne réponse en premier dans la source (l'app mélange). Elle fait au plus 1,25 fois la plus longue mauvaise, et la part affichée « plus longue » reste sous 0,30. Mauvaises réponses plausibles.
- Chaque version a sa propre explication, et son énoncé se comprend seul : l'app peut montrer la version B sans la A. Un cas a du code dans toutes ses versions, ou dans aucune. Lignes de code de 38 caractères au plus. Pas de tableau dans un cas : l'app ne les affiche pas.
- Pas de tiret long, de points de suspension ni d'accent grave dans la prose. Pas de lettre accentuée : un test y voit du français.
- Éviter « always », « impossible », « costs nothing ». Distinguer ce que la norme garantit de ce qu'un navigateur montre. Donner les conditions d'une formule. Écrire dans l'énoncé la condition qui rend la réponse certaine : c'était le défaut le plus fréquent relevé à la relecture.
- Sources officielles consultées avant d'écrire, citées dans le compte rendu avec leur lien.
- **Toute réponse sur du code est mesurée** : exécutée, sur le code affiché, dans Chrome et Firefox (ou Node pour du JavaScript sans page). Une réponse non mesurée est signalée.

## Les outils (`tools/authoring`)

- `setup.sh` : machine neuve, installe les dépendances et les deux navigateurs.
- `lib.py` : cartes, questions, cas, contrôle des longueurs. `csslib.py` : mesures dans Chrome et Firefox (`W` mesuré, `V` non mesuré, `KC` cas avec code). `htmllib.py` : la même chose avec du code HTML et des scripts. `jslib.py` : JavaScript exécuté dans Chrome et Firefox, console relue, vrai clic, mémoire libérée (Node). `pylib.py` : programmes Python.
- `exemple_html_forms.py` et `exemple_css_robust.py` : deux chapitres publiés, **modèles à imiter**. `js_deep.py`, `js_perf.py`, `js_state.py`, `js_arch.py` et `js_live.py` : les chapitres JavaScript 6 à 10 (`js_arch.py` mesure aussi plusieurs fichiers dans Node et les types).

```
export PYTHONUTF8=1
PYTHONPATH=tools/authoring python3 tools/authoring/<chapitre>.py   # depuis la racine
bash tools/authoring/integrate.sh <unité>                          # liste les paires proches
python3 tools/authoring/pairs.py dist/authoring <unité> --ok       # après les avoir relues
bash tools/authoring/check.sh                                      # tous les tests et le site
node tools/authoring/serve.cjs                                     # le site sur le port 8123
```

Essayer ensuite un cas entier et une question dans l'app, au format téléphone (375 × 812) : dans `localStorage`, `progress.v1`, mettre dans `state.progress.questions` une entrée `{key, seen, correct: 0, streak: 0, lastAnswerCorrect: false, lastSeenAt: <date passée>, inReview: true}` (`seen` 0 = version A, 1 = version B), puis ouvrir `/session/review`. Contrôler la console et l'absence de défilement horizontal.

## Dans le cloud

- Commencer par `bash tools/authoring/setup.sh`. Testé dans le cloud le 24 décembre 2026 : Chrome et Firefox (pris sur conda-forge) mesurent les deux exemples sans écart. `csslib.py` affiche « ABSENT » si un navigateur manque. Dans ce cas, essayer une autre installation permise par l'environnement. À défaut, le dire au propriétaire : les réponses ne sont alors pas vérifiées dans ce navigateur.
- Le propriétaire est sur son téléphone : messages courts, une question à la fois, commit et push après chaque étape terminée.

## Publier, après « Publie »

Depuis le cloud, pousser sur `main` et lancer `gh workflow run update.yml --ref main -f message=…` fonctionnent (essayé le 24 décembre 2026). Le site lui-même n'y est pas joignable : contrôler la branche `gh-pages`.

1. Tout est sauvegardé, `check.sh` passe, et `origin/main` est un ancêtre de la version (`git merge-base --is-ancestor`).
2. Amener `main` sur cette version, sans jamais forcer. Si la session n'en a pas le droit, ouvrir une pull request et donner le lien au propriétaire, qui la valide.
3. Mise à jour du téléphone : onglet Actions, « Mise à jour à distance », « Run workflow », branche `main`, une ligne de description. Si la session ne peut pas la lancer, guider le propriétaire dans l'app GitHub.
4. Vérifier que les trois opérations sont réussies (mise à jour, site, CI) et que le site contient les nouveaux titres.
