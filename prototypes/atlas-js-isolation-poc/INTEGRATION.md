# ATLAS JS INTEGRATION 01 — workspace JavaScript expérimental local

Ce document décrit l'intégration expérimentale du prototype durci
`atlas-js-isolation-poc@1` dans ATLAS (branche `academy/atlas-js-integration`,
base `c97517167f7d510cb50532b6ffad06a05dfb6622`). Il documente l'activation,
les frontières d'isolation, le modèle de document, la démo, la persistance et
l'exclusion QA6. Le rapport de mission `ATLAS-JS-INTEGRATION-01-REPORT.md`
(racine, non suivi) contient les preuves d'exécution et la recette locale.
**Évaluation expérimentale 01 (`atlas-js-evaluation@1`) :** voir
`EVALUATION-CONTRACT.md` — commande `Run tests` distincte de `Run`, valideur
AST synchrone `atlas-js-sync-subset@1`, profil d'évaluation sans
Promise/Proxy et eval/Function neutralisés, trois exercices pilotes hors
curriculum, attendus/notation dans le correcteur hôte, aucun crédit durable.
**Revue 01 (JS-EVAL-001 à 003) :** le valideur traite toutes les fins de ligne
ECMAScript (LF/CRLF/CR/U+2028/U+2029) et les early errors de portée stricte ;
chaque pilote conserve ses scénarios fixes et ajoute 3 scénarios générés
bornés/reproductibles par graine (attendus calculés dans le correcteur hôte) ;
`summarizeAtlasJsEvaluation` exige exactement un résultat valide par scénario
attendu et transforme toute incohérence en résultat technique non évalué.
Preuves et limites : `ATLAS-JS-EVALUATION-REVIEW-01-REPORT.md`.
**Module 2 — JavaScript Fundamentals (curriculum expérimental local) :** voir
`academy/atlas/JS-CURRICULUM.md`, `ATLAS-JS-CURRICULUM-01-REPORT.md` et
`ATLAS-JS-CURRICULUM-REVIEW-01-REPORT.md` — six activités progressives +
mini-projet `atlas.js-order-engine`, contrat `atlas-js-curriculum@1`, édition
courante `atlas-js-module2@3`, politique durable `atlas-js-module2-durable@3`,
référentiels courants `atlas:atlas.js-*@3` (les `@2`/`@1` remplacés restent gelés,
documentés et non crédités), scénarios fixes et générés, correcteur hôte, `Run` libre
distinct de `Run tests`. **Revue 01 (M2-001 à M2-005) :** portes
`sync-subset`/`observations-valid` obligatoires avant toute attribution de
compétence ; solution de référence repliable accessible au clavier suivie
comme assistance distincte des indices (jamais `independent` après
consultation, pas d'effacement silencieux, non-rétroactif) ; starter de débogage
avec appel d'exemple reproduisant la `TypeError` au `Run` libre ; 18 scénarios
fixes de validation couvrant toutes les catégories promises (32 fixes + 5
générés) et variantes incomplètes rejetées ; libellé `order-regular` et
exemples guidés/règles/résultats corrigés. **PERSISTENCE 01 :** persistance
locale expérimentale des sept activités Module 2 dans la base ATLAS existante
(`skilltrail.atlas` v2, section `javascript` v1, contrat
`atlas-js-persistence@1`) — brouillons, révisions bornées, tentatives du vrai
`Run tests`, assistance persistée, sauvegardes natives/globales v2 ; les
pilotes expérimentaux restent en mémoire, les tentatives JS ne créditent aucun
skill ni passeport. Aucune extension du sous-ensemble synchrone, aucun crédit
durable, pilotes expérimentaux conservés séparément. Voir
`academy/atlas/JS-PERSISTENCE.md`.

## 1. Périmètre et garanties

- **Expérimental, local uniquement, sans curriculum versionné.** Aucun
  élément de compétence JavaScript, aucune activité évaluée, aucun référentiel
  ou crédit n'est ajouté. La démo est unique (mini-panier fictif « Harbor &
  Pine »).
- **Persistance locale limitée à Module 2 (PERSISTENCE 01).** Les brouillons,
  révisions, tentatives évaluées et événements d'assistance des activités
  Module 2 sont persistés dans la base ATLAS existante `skilltrail-atlas`
  (document `skilltrail.atlas` v2, section `skilltrail.atlas.javascript` v1)
  via le même moteur transactionnel/verrou, et inclus dans les sauvegardes
  natives ATLAS v2 et globales v2 (v1 historiques toujours lisibles). Les
  pilotes expérimentaux, le code de démonstration, les snapshots et la console
  restent en mémoire de l'onglet ; aucun `localStorage` ATLAS, aucune preuve ni
  crédit dans le passeport, aucune exécution de code à la lecture/import. Les
  formats Finance/Python et global v1 restent inchangés. Détails :
  `academy/atlas/JS-PERSISTENCE.md`.
- **Diagnostics uniquement.** Un statut `ok` est un fait d'exécution borné,
  jamais une preuve pédagogique, une validation automatique ou un crédit de
  compétence. Timeout, mémoire, pile, sortie, microtâches, DOM, Stop, erreur ou
  rejet non géré ne sont jamais `ok`.
- **Contrat d'exécution conservé.** `atlas-js-execution-contract@1` reste la
  référence (`EXECUTION-CONTRACT.md`) : surface évaluable synchrone + clic
  contrôlé ; `Promise`/`async`/`await` restent expérimentaux et hors périmètre.
  Aucune extension de la façade `Promise`, aucun parseur, aucun QuickJS
  modifié, aucune nouvelle dépendance : le Runner/Worker existants sont
  réutilisés, avec un champ optionnel `document` rétrocompatible.

## 2. Activation et configuration

- L'activation historique `?atlas=1` sur hôte de développement local
  (`localhost`, `127.0.0.1`, `::1` en http/https) reste inchangée et **ne
  charge ni n'affiche** le workspace JavaScript.
- Le workspace exige un **double opt-in local distinct** :
  `?atlas=1&atlas-js=1` (`isAtlasJsWorkspaceRequested`, `academy/atlas/activation.mjs`).
  `?atlas-js=1` seul n'active rien. Un hôte non loopback reste désactivé.
- La configuration est lue depuis `./js-runner-origin.json` par rapport au
  module client (`academy/atlas/js-runner-origin.json`). Le fichier suivi
  contient `{"runnerOrigin": null}` : par défaut, le workspace est
  **désactivé proprement** (aucune iframe, aucun bouton d'ouverture, aucun
  changement pour HTML/CSS ATLAS).
- Le serveur local d'intégration
  (`academy/tools/serve-atlas-js.py`) sert sur la route Academy
  `/atlas/js-runner-origin.json` la configuration effective
  `{runnerOrigin, servedSha, contract}`. Une configuration absente, en erreur
  HTTP, mal formée, non loopback, identique à l'origine Academy ou non propre
  désactive le workspace avec un message explicite ; les activités HTML/CSS
  ATLAS restent disponibles et fonctionnelles.
- Origine Runner : http(s), sans identifiants/chemin/requête/fragment, hôte
  loopback (`localhost`/`127.0.0.1`/`::1`), différente de l'origine Academy
  **et de l'origine du Runner Python** publiée par le serveur local sur
  `/python/runner-origin.json` (le client refuse explicitement une
  configuration pointant vers cette origine). L'iframe n'est créée qu'au
  premier Run, jamais au chargement de la page.
- **Cycle de connexion (JSI-004)** : le timeout de handshake de 15 000 ms est
  armé avant l'iframe et reste actif après `ready` jusqu'à un message
  `connected` valide ; un silence avant `ready` ou après `ready`, une erreur
  d'iframe, un `ready`/`connected` malformé échouent explicitement avec
  nettoyage (iframe retirée, listener retiré, port fermé, timers annulés) et
  permettent une reconnexion propre. `reset()`/`destroy()` pendant le
  handshake rejettent le démarrage en attente ; un port/iframe obsolète ne
  peut plus livrer de message ou de résultat tardif (garde d'identité du port
  courant + `onmessage=null`). Quitter le workspace ATLAS pendant un
  démarrage en cours appelle `leave()` et annule le handshake. Un message
  `connected` reçu sans `startDeferred` ou après connexion est ignoré.

## 3. Architecture de l'intégration

| Fichier | Rôle |
|---|---|
| `academy/atlas/js-workspace.mjs` | Adaptateur UI expérimental : éditeur, Run, Stop, Reset, clic contrôlé, console/diagnostics, aperçu, états code enregistré / code exécuté / résultat, invalidation des résultats périmés. |
| `academy/atlas/js-client.mjs` | Client Academy du Runner : lecture/validation de config (rejet des origines Academy, non loopback et Python Runner), handshake `hello`/`ready`/`connect` par origine + source avec timeout de 15 s couvrant tout le cycle jusqu'à `connected`, échec explicite sur `ready`/`connected` malformé, `MessageChannel` filtrant les ports obsolètes, validation stricte des messages et résultats, watchdog hôte 5 s, `run/event/stop/reset/destroy`. |
| `academy/atlas/js-document.mjs` | Construction du modèle de document `{nodes:[...]}` à partir du HTML assaini par `academy/atlas/html.mjs` (`sanitizeHtml`, `parseHtml`, `ATLAS_RENDER_TAGS`), avec limites explicites. |
| `academy/atlas/js-demo.mjs` | Démo unique Harbor & Pine : HTML/CSS du sous-ensemble ATLAS et script synchrone de mini-panier. |
| `academy/atlas/ui.mjs`, `academy/academy.mjs` | Branchement minimal : entrée `atlas-js-open` uniquement si demandé et config valide, route `atlas:js`, notices contrat/limites, aucun stockage. |
| `academy/tools/serve-atlas-js.py` | Serveur local trois origines pour la recette : Academy `127.0.0.1`, Runner Python `localhost`, Runner JS `localhost` sur un port distinct ; CSP dédiées ; `/config.json` Runner JS ; `/shared/protocol.mjs`. |
| `academy/tests/browser/test_atlas_js.py` | Tests navigateur permanents de l'intégration (Chromium, Firefox, WebKit Playwright). |
| `academy/atlas/js-workspace.test.mjs`, `academy/atlas/js-client-lifecycle.test.mjs`, `academy/atlas/js-evaluation.test.mjs` | Tests Node : activation, sanitizer `button`/`type="button"`, modèle de document/limites, protocole, validateurs client, diagnostics, absence de compétence/référentiel JS ; cycle de vie du client avec transport simulé ; valideur de sous-ensemble synchrone, protocole d'évaluation, correcteur hôte pilote, limites et absence de crédit durable. |
| `academy/atlas/js-evaluation.mjs`, `js-diagnostics.mjs`, `prototypes/atlas-js-isolation-poc/shared/js-subset.mjs`, `EVALUATION-CONTRACT.md` | Contrat `atlas-js-evaluation@1` : 3 pilotes techniques hors curriculum (revenu, total panier, compteur/total DOM), correcteur hôte de confiance (attendus/notation jamais envoyés au Worker), valideur syntaxique structuré sans dépendance `atlas-js-sync-subset@1`, profil d'évaluation sans Promise/Proxy + verrouillage eval/Function, commande `Run tests` distincte de `Run`, résultats individuels attendu/obtenu, aucun crédit/persistance. |
| `prototypes/atlas-js-isolation-poc/shared/protocol.mjs` | Limites document, `DOCUMENT_ELEMENT_TAGS`, raison `invalid-document`, `validateDocumentModel`, `document` optionnel dans `run`/`execute-run`. Le chemin sans `document` (fixture fixe du prototype) est inchangé. |
| `prototypes/atlas-js-isolation-poc/runner/virtual-dom.mjs` | Mode fixture inchangé + mode document : références internes opaques `_nN` strictement disjointes des ids HTML (`htmlId` conserve l'id HTML original, casse, doublons et absents), références internes jamais sérialisées/exposées ; `querySelector` avec balises insensibles à la casse et ids/classes sensibles à la casse ; arbre attaché seul pour les requêtes, les cibles d'événements et le snapshot ; `textContent` remplacé détache les descendants (références préexistantes conservées comme objets détachés, mutations invisibles dans l'aperçu) ; sérialisation HTML échappée. |
| `prototypes/atlas-js-isolation-poc/runner/worker.js`, `runner/runner.js` | Transmission du `document` optionnel validé ; en mode document, `elements: []` et `snapshotHtml` borné (≤ 12 000 caractères). `guest-bootstrap.mjs`, `vendor/quickjs/` et le manifeste vendorisé ne sont pas modifiés. |

### 3.1 Ressources et limites

Limites existantes conservées : 1 000 ms d'exécution, 8 MiB QuickJS, 128 KiB
de pile, 250 microtâches, 300 opérations DOM, 1 000 appels hôte, 100 entrées
console (16 arguments, 500 caractères/argument), 12 000 caractères de code,
snapshot 12 000 caractères, watchdog Worker 1 600 ms, watchdog hôte 5 000 ms.
Limites du modèle de document : 300 nœuds, 120 éléments, profondeur 24,
12 000 caractères de texte, 12 attributs et 200 caractères par attribut,
8 classes par élément. Un dépassement renvoie une erreur explicite ou
`DomLimitError`, jamais une troncature silencieuse côté modèle.

### 3.2 Modèle de document et aperçu

- Le modèle est construit uniquement depuis le HTML déjà assaini par
  l'allowlist ATLAS (`ATLAS_RENDER_TAGS`) : balises ATLAS + `button` inerte ;
  attributs limités à `id`, `class`, `href` (fragment `#...` sur `a`
  uniquement), `title`, `aria-label`, `lang`, `dir`, `role`,
  `aria-labelledby`, `aria-describedby`, `type` (`type="button"` uniquement
  sur `button`). Scripts, gestionnaires d'événements, styles inline, URL
  externes, formulaires, médias, SVG/iframes et attributs inconnus ne
  franchissent ni `sanitizeHtml` ni `validateDocumentModel`.
- En mode document, le Worker renvoie `snapshotHtml` (sérialisé échappé et
  borné) et `elements: []`. L'hôte ré-affiche ce snapshot avec
  `renderPreviewDocument` (sanitizers HTML/CSS ATLAS existants) dans l'iframe
  d'aperçu `sandbox=""` avec CSP `script-src 'none'` : **aucun script
  apprenant ne s'exécute dans l'aperçu**, un clic dans l'aperçu ne déclenche
  rien. Le seul clic est le bouton de confiance de l'hôte `#add-item`
  (événement virtuel `click` sur le DOM virtuel du Worker).
- **Sélecteurs (JSI-001)** : les noms de balise sont insensibles à la casse
  (`SECTION#MixedCase`), tandis que les ids et les classes restent sensibles à
  la casse comme `document.querySelector` en HTML (`#MixedCase` ≠
  `#mixedcase`, `.Featured` ≠ `.featured`). Sélecteurs supportés : `#id`,
  `.class`, `tag`, `tag#id`, `tag.class` (et leurs combinaisons acceptées par
  la grammaire compound bornée existante).
- **Références internes et ids HTML (JSI-003)** : en mode document, chaque
  élément reçoit une référence interne opaque `_nN` (espace de noms disjoint
  des ids HTML ATLAS valides qui commencent par une lettre, y compris des ids
  ressemblant à des identifiants générés comme `el-1`). `htmlId` conserve l'id
  HTML exact (casse préservée, doublons et absents autorisés). Les références
  internes ne sont jamais sérialisées dans le snapshot ni renvoyées à
  l'apprenant ; le wrapper `Element` les conserve dans une `WeakMap` captive.
  `querySelector('#id')`, `querySelector('.class')` et les cibles d'événements
  résolvent la première occurrence **rattachée** en ordre document (casse
  exacte pour id/classe) ; plusieurs éléments peuvent partager les mêmes
  classes ; le snapshot conserve les attributs `id`/`class` d'origine.
- **Arbre attaché, éléments détachés et événements (JSI-002)** : le modèle est
  un arbre. Remplacer `element.textContent` retire tous les descendants
  éléments de l'arbre rattaché : ils disparaissent du snapshot, ne sont plus
  retournés par `document.querySelector` (même par id/classe) et ne peuvent
  plus être la cible d'un clic contrôlé (cible introuvable →
  `UnknownElementError`, le listener détaché n'est jamais invoqué). Une
  référence préexistante à un descendant détaché reste utilisable comme objet
  détaché (lire/écrire son `textContent`/`classList`/listener), mais ses
  mutations n'affectent jamais le snapshot ni l'aperçu. Les listeners sont
  indexés par référence interne ; une cible d'événement est un id HTML et
  jamais une référence interne. Sémantiques natives hors périmètre :
  réattachement/insertion (`appendChild`, `remove`, `insertBefore`, clone),
  collections vivantes (`children`, `parentNode`, `querySelectorAll`),
  propagation/bubbling, formulaires, timers, layout, réseau et stockage.
  Le DOM virtuel n'est pas le DOM navigateur : pas de
  `innerHTML`/CSSOM/`querySelectorAll`/propagation/layout/timers/réseau/
  stockage.

### 3.3 UI, états et résultats périmés

- Libellés distincts : **Saved code** (aucun — jamais sauvegardé), **Executed
  code** (snapshot du code réellement exécuté, avec run id), **Execution
  result** (statut, timings, console, erreur pédagogique + technique bornée).
- Toute modification de l'éditeur efface immédiatement le résultat affiché,
  l'aperçu et la console, désactive le clic contrôlé et explique que l'ancien
  résultat n'était pas celui du code courant. Si l'éditeur change pendant une
  exécution ou un clic, la réponse arrivante est ignorée/écartée et la
  session invalidée ; elle n'est jamais présentée comme le résultat du code
  saisi.
- `Run` (ou Ctrl/Cmd+Entrée) démarre un Worker/contexte/virtual DOM neufs.
  `Stop` interrompt la commande en cours (ou annule un démarrage avant envoi)
  et invalide la session ; le résultat `stopped` n'est jamais un succès.
  `Reset execution session` détruit l'iframe/client et la session, revient à
  l'aperçu de base ; le prochain Run repart d'un Runner neuf. `Restore demo
  script` recharge le script de démo dans l'éditeur sans l'exécuter.
- Le panneau « Supported features and explicit limits » rappelle les
  fonctionnalités synchrones/DOM virtuel supportées, les limites, les API
  indisponibles et le statut expérimental de `Promise`/`async`/`await`.

### 3.4 Démo Harbor & Pine

Document HTML fixe et lisible (sous-ensemble ATLAS assaini, sans curriculum) :
`#add-item` (`button type="button"`), `#qty`, `#cart-status`, `#cart-total`,
`#cart-note`, `#cart`, plus textes/classes d'état. Le script par défaut est
synchrone : au clic contrôlé, il incrémente la quantité, ajoute un article,
recalcule le montant (40 € puis 80 €), modifie les textes (`#cart-status`,
`#cart-total`, `#cart-note`), ajoute/retire/toggle les classes CSS
(`highlight`, `muted`, `discount`) et journalise `console.log('added',
quantity, amount)`. L'aperçu sandboxé reflète le snapshot de la session
affichée.

## 4. Frontières d'isolation et serveur local

`academy/tools/serve-atlas-js.py` démarre trois origines loopback distinctes :

| Rôle | Origine par défaut | Contenu | CSP / en-têtes |
|---|---|---|---|
| Academy | `http://127.0.0.1:8775` | `academy/` (fichiers statiques) | `default-src 'self'; script-src 'self'; style-src 'self' 'unsafe-inline'; img-src 'self' data: blob:; connect-src 'self'; frame-src <pythonRunner> <jsRunner>; object-src 'none'; base-uri 'none'; form-action 'none'; frame-ancestors 'none'` + `nosniff`, `no-referrer`, `no-cache`. Route `/atlas/js-runner-origin.json` = config locale ; `/python-runner/*` refusé (404). |
| Runner Python | `http://localhost:8776` | `academy/python-runner/` | CSP runner existante réutilisée (`serve-python.py`), `same-origin`, `no-cache`. |
| Runner JS | `http://localhost:8777` | `prototypes/atlas-js-isolation-poc/runner/` + `/shared/protocol.mjs` | `default-src 'none'; script-src 'self' 'wasm-unsafe-eval'; worker-src 'self'; connect-src 'self'; img/font/media-src 'none'; style-src 'self'; object-src 'none'; base-uri 'none'; form-action 'none'; frame-ancestors <academyOrigin>` + `nosniff`, `no-referrer`, `no-store`, `same-origin`, `Permissions-Policy` restrictive. `/config.json` = `{hostOrigin, servedSha}`. |

- Tous les sockets écoutent exclusivement sur `127.0.0.1` ; aucune exposition
  externe, aucun secret, aucune télémétrie, aucun coût. Les ports sont
  configurables (`--academy-port`, `--python-runner-port`, `--js-runner-port`,
  `0` = port libre pour les tests). `ATLAS_JS_SERVED_SHA` peut forcer le SHA
  affiché ; sinon le serveur lit `git rev-parse HEAD` (40 hex) ou `unknown`.
- L'iframe Runner (`#atlasJsRunnerFrame`, `hidden`) est créée par le client
  Academy sous `sandbox="allow-scripts allow-same-origin"`,
  `referrerpolicy="no-referrer"`, `src=<jsRunner>/`. Le code apprenant
  s'exécute uniquement dans le Worker QuickJS-WASM de cette origine distincte ;
  il n'a ni `fetch`/XHR/WebSocket, ni `localStorage`/`sessionStorage`/
  IndexedDB, ni accès au parent (origine différente + sandbox + CSP), ni DOM
  navigateur, ni timers. L'hôte ne transmet que des messages validés
  schéma/identifiant et ne rend que du texte échappé ou un snapshot assaini
  dans l'aperçu `sandbox=""` (objets, SVG, images, scripts et iframes
  bloqués).
- Les tests navigateur vérifient les marqueurs synthétiques
  (`SYNTHETIC_*_MARKER_DO_NOT_USE_REAL_DATA`) avant/après attaques : stockages
  Academy/Python inchangés, `localStorage`/`sessionStorage`/IndexedDB du Runner
  vides, aucune requête hors des trois origines loopback, aucun dialogue/popup,
  en-têtes CSP et isolement des routes.
- Limite honnête : `?atlas=1&atlas-js=1` et la CSP sont des mécanismes de
  désactivation/limitation, pas une authentification ; un hôte compromis ou un
  accès devtools au propre profil de l'utilisateur reste hors modèle. Le
  serveur local n'a pas de TLS (loopback uniquement).

## 5. Garde-fou de packaging QA6 (JSI-005) et non-régression

**Constat corrigé (revue 01, JSI-005) :** le feature flag local
(`?atlas=1&atlas-js=1`), l'inertie par défaut et la CSP ne sont **pas** une
exclusion physique des fichiers. Les règles réelles de `build-qa.py` doivent
être lues telles quelles ; cette mission ne modifie ni les workflows, ni les
épingles QA6, ni le packaging actif.

### 5.1 Règles réelles de `build-qa.py` / `verify-qa.py`

- `build-qa.py` énumère `git ls-files -z -- academy` à `HEAD` puis ignore
  uniquement : `academy/tests/**`, `academy/tools/**`,
  `academy/python-runner/**`, `academy/deploy/**`, les chemins cachés, les
  fichiers `*.test.mjs`, et sous `academy/vendor/` tout sauf
  `vendor/codemirror/codemirror.bundle.mjs` et
  `vendor/codemirror/LICENSES.txt`. Il copie ensuite depuis `HEAD` les
  fichiers restants d'extension `.html`, `.css`, `.mjs`, `.js`, `.json`,
  `.csv`, `.svg`, `.png`, `.webp`, `.woff2` ou nommés `LICENSES.txt`.
- **Conséquence si `build-qa.py` était lancé sur un commit contenant cette
  intégration** : `academy/atlas/js-client.mjs`, `js-demo.mjs`,
  `js-document.mjs`, `js-workspace.mjs`, `js-evaluation.mjs`,
  `js-diagnostics.mjs` et `academy/atlas/js-runner-origin.json`
  seraient **physiquement copiés** dans `qa-dist/academy/` (comme
  `academy/atlas/ui.mjs`, `html.mjs`, `activation.mjs`, etc.). Seuls
  `academy/atlas/js-workspace.test.mjs`, `js-client-lifecycle.test.mjs` et
  `js-evaluation.test.mjs` seraient exclus (règle `*.test.mjs`), avec `academy/tests/**`,
  `academy/tools/serve-atlas-js.py`, `academy/tools/build-qa.py`,
  `academy/deploy/**` et tout `prototypes/**`.
- **Hors périmètre de packaging `academy/`** : `prototypes/atlas-js-isolation-poc/**`
  (Runner, Worker, bootstrap, protocole, vendor QuickJS-WASM, tests,
  documentation) n'est jamais copié par `build-qa.py` ; `academy/tests/**` et
  `academy/tools/**` ne sont pas copiés dans `qa-dist/academy/` ;
  `academy/python-runner/**` alimente le bundle `runner/` séparé avec ses
  fichiers propres (`index.html`, `runner.mjs`, `worker.mjs`, `sw.js`,
  `harness.py`, Pyodide) ; certains fichiers générés (`python/runner-origin.json`,
  `runner/config.json`, `academy/version.json`, `_headers`) sont écrits par
  `build-qa.py` et non copiés tels quels depuis `HEAD`.
- **Protection réelle apportée par le commit produit épinglé** :
  `build-qa.py` fixe `RELEASE="qa6"` et
  `PRODUCT="855d41b5b82263d1eaf2f795fadee6c4d7813ae5"` (refuse toute variable
  `QA_PRODUCT_COMMIT` différente) ; `verify-qa.py` épingle indépendamment le
  même produit et la même release, exige que le commit produit existe et soit
  ancêtre de `HEAD`, recalcule `git diff EXPECTED_PRODUCT..HEAD -- academy
  <outils exclus>`, exige que `release.json.productDiff` corresponde exactement
  et qu'aucun chemin hors `qa-fixes.json` (qui doit rester vide pour QA6) ne
  diffère du produit approuvé, puis **reconstruit l'inventaire attendu depuis
  `git ls-tree EXPECTED_PRODUCT -- academy`** (blobs, manifestes, en-têtes,
  CSP) et compare les octets du bundle. Un bundle QA6 officiel reste donc
  celui du commit produit épinglé `855d41b5…`, où aucun fichier de cette
  intégration expérimentale n'existe ; un bundle construit depuis le `HEAD`
  expérimental contenant ces fichiers serait refusé par `verify-qa.py`
  (`productDiff` inattendu et inventaire différent). En revanche
  `build-qa.py` seul ne refuse pas ces fichiers : il ne faut pas le présenter
  comme un mécanisme d'exclusion, et aucun bundle QA6 n'est construit ni
  déployé depuis cette branche.
- **Aucun changement actif** : `academy/tools/build-qa.py`,
  `verify-qa.py`, `check-qa-live.py`, `academy/deploy/qa-fixes.json`,
  `academy/_headers.example` et `academy/python-runner/_headers` restent
  inchangés (aucun `localhost:18797`, aucun `atlas-js`, aucune origine JS
  Runner dans les en-têtes hébergés). Le fichier suivi
  `academy/atlas/js-runner-origin.json` vaut `{"runnerOrigin": null}` : sur un
  hôte hébergé/non loopback, le workspace JS reste inerte et non activé, mais
  cela ne retire pas les fichiers du paquet.

### 5.2 Procédure future (hors périmètre de cette mission)

- **Exclusion physique si l'expérimentation reste hors produit** : déplacer
  les modules clients expérimentaux hors de `academy/` (par exemple sous
  `prototypes/`), ou ajouter une règle d'exclusion explicite dans les deux
  outils de packaging et leurs tests, avec décision de la direction technique ;
  ne jamais se contenter du feature flag local. Toute modification de
  `build-qa.py`/`verify-qa.py` exige un arbitrage de pin QA et n'est pas faite
  ici.
- **Intégration autorisée dans un futur produit** : nouvel arbitrage de pin
  (`PRODUCT`/release mis à jour dans `build-qa.py` et `verify-qa.py`), revue
  des en-têtes hébergés (CSP Academy `frame-src` pour l'origine JS Runner
  séparée, `frame-ancestors` du Runner JS) et des origines de déploiement,
  reconstruction/vérification complète du bundle depuis le nouveau commit
  produit, puis recette indépendante ; aucune activation publique sans cette
  décision.
- **Tests nécessaires pour démontrer une future exclusion** : test exécutant
  la logique de copie de `build-qa.py` (ou important sa fonction) sur un
  checkout contenant les fichiers expérimentaux et vérifiant que le manifeste
  `academy/` ne contient ni `academy/atlas/js-*.mjs` ni
  `js-runner-origin.json` tout en conservant les modules ATLAS légitimes ;
  test `verify-qa.py` passant sur le bundle du produit épinglé et échouant si
  un fichier expérimental est injecté ou si `productDiff` diffère des
  `qa-fixes` autorisés ; contrôle des manifestes Academy/Runner (séparation
  stricte, aucun fichier Runner dans Academy) ; test des en-têtes hébergés
  (CSP `frame-src` limitée aux origines approuvées, aucune origine JS Runner
  tant que non autorisée) ; conservation des tests d'activation/config
  existants (le flag n'étant qu'une défense d'exécution). Aucun de ces tests
  de packaging n'est ajouté ni exécuté dans la présente mission de correction.

- Les tests de non-régression HTML/CSS ATLAS (`test_atlas.py`), les tests Node
  Academy (dont sauvegardes/backups), les tests navigateur d'intégration et
  les tests du prototype sont rejoués sur le SHA candidat (voir le rapport et
  `ATLAS-JS-INTEGRATION-REVIEW-01-logs/`).

## 6. Tests et recette locale

```powershell
# Tests Node (depuis la racine du dépôt)
node --test "academy/**/*.test.mjs"
node --test prototypes/atlas-js-isolation-poc/tests/vendor.test.mjs prototypes/atlas-js-isolation-poc/tests/hardening.test.mjs

# Tests navigateur de l'intégration (Chromium par défaut ; virgules pour plusieurs moteurs)
$env:PY_BROWSERS = 'chromium,firefox,webkit'
python -m pytest academy/tests/browser/test_atlas_js.py -q -rs -p no:cacheprovider

# Non-régression ATLAS existante
python -m pytest academy/tests/browser/test_atlas.py -q -rs -p no:cacheprovider

# Prototype complet (3 moteurs)
$env:PY_BROWSERS = 'chromium,firefox,webkit'
python -m pytest prototypes/atlas-js-isolation-poc/tests/test_poc.py prototypes/atlas-js-isolation-poc/tests/test_hardening.py prototypes/atlas-js-isolation-poc/tests/test_execution_contract.py prototypes/atlas-js-isolation-poc/tests/test_concurrency.py -q -rs -s -p no:cacheprovider

# Instance locale de recette (trois origines loopback distinctes)
python academy/tools/serve-atlas-js.py --academy-port 18795 --python-runner-port 18796 --js-runner-port 18797
# Ouvrir http://127.0.0.1:18795/?atlas=1&atlas-js=1
```

Notes de couverture : Playwright WebKit n'est pas Safari physique ; aucun
test mobile, lecteur d'écran réel, hôte public ou audit exhaustif/fuzzing
QuickJS-WASM n'est réalisé. Les résultats détaillés, tests non exécutés,
risques résiduels et limites figurent dans les rapports
`ATLAS-JS-INTEGRATION-01-REPORT.md` (intégration) et
`ATLAS-JS-INTEGRATION-REVIEW-01-REPORT.md` (corrections JSI-001 à JSI-005).
