# ATLAS JS INTEGRATION 01 — workspace JavaScript expérimental local

Ce document décrit l'intégration expérimentale du prototype durci
`atlas-js-isolation-poc@1` dans ATLAS (branche `academy/atlas-js-integration`,
base `c97517167f7d510cb50532b6ffad06a05dfb6622`). Il documente l'activation,
les frontières d'isolation, le modèle de document, la démo, la persistance et
l'exclusion QA6. Le rapport de mission `ATLAS-JS-INTEGRATION-01-REPORT.md`
(racine, non suivi) contient les preuves d'exécution et la recette locale.

## 1. Périmètre et garanties

- **Expérimental, local uniquement, sans curriculum versionné.** Aucun
  élément de compétence JavaScript, aucune activité évaluée, aucun référentiel
  ou crédit n'est ajouté. La démo est unique (mini-panier fictif « Harbor &
  Pine »).
- **Aucune persistance JavaScript.** Le code de l'éditeur, les snapshots, les
  résultats et la console restent en mémoire de l'onglet. Aucune écriture
  IndexedDB, `localStorage`, `sessionStorage`, sauvegarde native/globale,
  export ou nouvelle preuve dans le passeport. Les formats de sauvegarde
  Finance, Python et ATLAS sont inchangés.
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
  loopback (`localhost`/`127.0.0.1`/`::1`), différente de l'origine Academy.
  L'iframe n'est créée qu'au premier Run, jamais au chargement de la page.

## 3. Architecture de l'intégration

| Fichier | Rôle |
|---|---|
| `academy/atlas/js-workspace.mjs` | Adaptateur UI expérimental : éditeur, Run, Stop, Reset, clic contrôlé, console/diagnostics, aperçu, états code enregistré / code exécuté / résultat, invalidation des résultats périmés. |
| `academy/atlas/js-client.mjs` | Client Academy du Runner : lecture/validation de config, handshake `hello`/`ready`/`connect` par origine + source, `MessageChannel`, validation stricte des messages et résultats, watchdog hôte 5 s, `run/event/stop/reset/destroy`. |
| `academy/atlas/js-document.mjs` | Construction du modèle de document `{nodes:[...]}` à partir du HTML assaini par `academy/atlas/html.mjs` (`sanitizeHtml`, `parseHtml`, `ATLAS_RENDER_TAGS`), avec limites explicites. |
| `academy/atlas/js-demo.mjs` | Démo unique Harbor & Pine : HTML/CSS du sous-ensemble ATLAS et script synchrone de mini-panier. |
| `academy/atlas/ui.mjs`, `academy/academy.mjs` | Branchement minimal : entrée `atlas-js-open` uniquement si demandé et config valide, route `atlas:js`, notices contrat/limites, aucun stockage. |
| `academy/tools/serve-atlas-js.py` | Serveur local trois origines pour la recette : Academy `127.0.0.1`, Runner Python `localhost`, Runner JS `localhost` sur un port distinct ; CSP dédiées ; `/config.json` Runner JS ; `/shared/protocol.mjs`. |
| `academy/tests/browser/test_atlas_js.py` | Tests navigateur permanents de l'intégration (Chromium, Firefox, WebKit Playwright). |
| `academy/atlas/js-workspace.test.mjs` | Tests Node : activation, sanitizer `button`/`type="button"`, modèle de document/limites, protocole, validateurs client, diagnostics, absence de compétence/référentiel JS. |
| `prototypes/atlas-js-isolation-poc/shared/protocol.mjs` | Limites document, `DOCUMENT_ELEMENT_TAGS`, raison `invalid-document`, `validateDocumentModel`, `document` optionnel dans `run`/`execute-run`. Le chemin sans `document` (fixture fixe du prototype) est inchangé. |
| `prototypes/atlas-js-isolation-poc/runner/virtual-dom.mjs` | Mode fixture inchangé + mode document : IDs internes uniques, première occurrence d'un id HTML conservée, doublons/absents reçoivent `el-N`, `querySelector('#id')` renvoie la première occurrence en ordre document, sérialisation HTML échappée. |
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
- IDs absents ou dupliqués : chaque élément reçoit un id interne unique
  déterministe (première occurrence d'un id HTML valide conservée, doublons et
  absents reçoivent `el-N`) ; `querySelector('#id')` renvoie la première
  occurrence en ordre document ; le snapshot HTML conserve les attributs `id`
  d'origine. Le DOM virtuel n'est pas le DOM navigateur : pas de
  `innerHTML`/CSSOM/`querySelectorAll`/propagation/bubbling/layout/formulaires/
  timers/réseau/stockage. Sélecteurs supportés : `#id`, `.class`, `tag`,
  `tag#id`, `tag.class`.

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

## 5. Exclusion QA6 et non-régression

- `academy/tools/build-qa.py` et `academy/tools/verify-qa.py` ne sont **pas
  modifiés** : les épingles P6 restent `PRODUCT=855d41b5b82263d1eaf2f795fadee6c4d7813ae5`
  et `RELEASE=qa6`. Les artefacts QA6 sont construits depuis ce commit produit
  épinglé, qui ne contient aucun composant de cette intégration expérimentale.
- Le Runner, le Worker, le bootstrap invité, le protocole et les dépendances
  QuickJS-WASM vendorisées restent sous `prototypes/atlas-js-isolation-poc/`,
  hors de l'arborescence `academy/` copiée dans les bundles QA6 ; aucune
  dépendance n'est ajoutée côté `academy/`.
- Côté client Academy, les nouveaux modules sont **inertes par défaut** : le
  fichier suivi `academy/atlas/js-runner-origin.json` vaut
  `{"runnerOrigin": null}` et aucun iframe/fetch Runner n'a lieu sans le double
  opt-in local et une config valide. Aucun changement n'est apporté aux
  en-têtes hébergés (`academy/_headers.example`, `academy/python-runner/_headers`),
  à la CSP de production, aux outils QA6, à `qa-fixes.json` ou au service
  worker ; aucune activation publique.
- Les tests de non-régression HTML/CSS ATLAS (`test_atlas.py`), les tests Node
  Academy (dont sauvegardes/backups), les tests navigateur d'intégration et
  les tests du prototype sont rejoués sur le SHA candidat (voir le rapport et
  `ATLAS-JS-INTEGRATION-01-logs/`).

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
risques résiduels et limites figurent dans `ATLAS-JS-INTEGRATION-01-REPORT.md`.
