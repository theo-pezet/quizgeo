# ATLAS JS isolation PoC 01 — prototype local (hors artefacts déployables)

**Statut :** prototype expérimental uniquement, branche `academy/atlas-js-isolation-poc` depuis `6d1150c86b6034b65b516ac5de0915f1f40ed7c9`.
**Pas un module de production, pas une validation de sécurité définitive, pas une autorisation d'intégration.** Rien dans `prototypes/` n'est construit, bundlé ou déployé avec Academy. Aucun fichier de `academy/`, du mobile, des workflows ou de Cloudflare n'est modifié.
**Contrat d'exécution 01 :** voir `EXECUTION-CONTRACT.md` — le premier curriculum JavaScript évaluera les fonctionnalités synchrones et les clics contrôlés ; `Promise`/`async`/`await` sont expérimentaux, hors compétences évaluées, et les statuts/diagnostics ne sont jamais des preuves pédagogiques.
**Intégration expérimentale 01 (workspace JS local ATLAS) :** voir `INTEGRATION.md` — activation `?atlas=1&atlas-js=1` sur loopback avec configuration Runner valide, document HTML du sous-ensemble ATLAS, démo unique, aucune persistance/crédit ; garde-fou de packaging QA6 (JSI-005) documenté : le feature flag n'exclut pas physiquement les fichiers sous `academy/atlas/`, la protection QA6 réelle reste le commit produit épinglé et `verify-qa.py`.
**Évaluation expérimentale 01 (`atlas-js-evaluation@1`) :** voir `EVALUATION-CONTRACT.md` — commande `Run tests` distincte de `Run`, valideur AST synchrone `atlas-js-sync-subset@1` + profil d'évaluation sans Promise/Proxy et eval/Function neutralisés, trois pilotes hors curriculum, attendus et notation dans le correcteur hôte, aucun crédit durable ; preuves et tests dans le rapport `ATLAS-JS-EVALUATION-01-REPORT.md`. **Revue 01 (JS-EVAL-001 à 003) :** voir aussi `ATLAS-JS-EVALUATION-REVIEW-01-REPORT.md` — fins de ligne ECMAScript complètes dans les commentaires/positions (LF/CRLF/CR/U+2028/U+2029), portée stricte alignée QuickJS, scénarios générés bornés et reproductibles par graine (attendus hôte uniquement), résumé d'évaluation à intégrité stricte ; limites locales documentées, aucun crédit durable.
**Module 2 — JavaScript Fundamentals (curriculum expérimental local) :** voir `academy/atlas/JS-CURRICULUM.md` — six activités progressives et le mini-projet `atlas.js-order-engine` dans l'univers Harbor & Pine, contrat `atlas-js-curriculum@1`, édition courante `atlas-js-module2@3`, politique durable `atlas-js-module2-durable@3`, référentiels courants `atlas:atlas.js-*@3` (les `@2`/`@1` remplacés restent gelés, documentés et non crédités), scénarios fixes + générés, correcteur hôte, `Run` libre distinct de `Run tests`. **Revue 01 (M2-001 à M2-005) :** portes obligatoires avant attribution de compétence ; consultation de la solution de référence suivie comme assistance distincte des indices en mémoire (jamais `independent`, pas d'effacement silencieux, non-rétroactif, modèle d'événement `atlas-js-curriculum-assistance@1` sans persistance) ; starter de débogage reproduisant la `TypeError` au `Run` libre ; validation du projet couverte par 18 scénarios fixes et variantes incomplètes rejetées ; libellé `order-regular` et exemples guidés/règles/résultats corrigés. Aucune extension du sous-ensemble synchrone ; crédit local durable `@3` dans le passeport, `@2`/`@1` non crédités, pilotes de diagnostic conservés séparément. **PERSISTENCE 01 :** voir `academy/atlas/JS-PERSISTENCE.md` — les brouillons, révisions (40/activité), tentatives évaluées du vrai `Run tests`, événements d'assistance et préférence d'activité des sept activités Module 2 sont conservés localement dans la base ATLAS existante (`skilltrail.atlas` v2, section `skilltrail.atlas.javascript` v1, contrat `atlas-js-persistence@1`) et inclus dans les sauvegardes natives/globales v2 ; migration v1 → v2 additive, sauvegardes v1 historiques lisibles, mode éditeur JS désactivé préservant/incluant les données existantes, crédit JavaScript local durable `@3` dans le passeport (jamais une certification), `@2`/`@1` non crédités, pilotes non persistés. Rapports : `ATLAS-JS-CURRICULUM-01-REPORT.md`, `ATLAS-JS-CURRICULUM-REVIEW-01-REPORT.md` et `ATLAS-JS-PERSISTENCE-01-REPORT.md`.

Ce prototype démontre l'architecture **Option 1+** approuvée pour expérimentation : code JavaScript apprenant exécuté dans **QuickJS-WASM** (`quickjs-emscripten` `0.32.0`, variante `release-sync`), dans un **Web Worker dédié**, sur une **origine locale distincte** de celle de l'hôte, avec DOM virtuel minimal, limites de ressources, interruption/watchdog, protocole strict et aperçu par instantané dans une iframe `sandbox=""` sans JavaScript apprenant.

## Démarrage local

Prérequis : Python 3.10+ (ou le venv du projet), Node.js 22+ pour les tests statiques, Playwright pour les tests navigateur. Aucun `npm install` n'est nécessaire à l'exécution : les dépendances QuickJS sont vendorisées dans `runner/vendor/quickjs/`.

Depuis la racine du dépôt :

```powershell
# Serveur local deux origines (host 127.0.0.1:8790, runner localhost:8791)
python prototypes/atlas-js-isolation-poc/serve.py --no-open

# Puis ouvrir dans le navigateur :
#   http://127.0.0.1:8790/          (hôte synthétique, usage manuel)
#   http://127.0.0.1:8790/?test=1   (ajoute le hook de test en lecture/écriture contrôlée)
```

Options : `--host-port`, `--runner-port`, `--no-open`. Au démarrage, `serve.py` affiche `Served SHA: <commit>` (lu depuis `git rev-parse HEAD` du checkout local, surchargeable par `ATLAS_JS_SERVED_SHA`, sans réseau) ; le SHA est aussi exposé par `/config.json` des deux origines et affiché dans la page hôte (`#servedSha`). Sans `--no-open`, le script tente d'ouvrir l'URL de l'hôte dans le navigateur par défaut. `Ctrl+C` arrête les deux serveurs. Les deux sockets écoutent exclusivement sur `127.0.0.1` ; l'hôte utilise `http://127.0.0.1:<port>` et le Runner `http://localhost:<port>` (origines distinctes par le hostname, comme la séparation du Runner Python).

Le Runner ne doit pas être ouvert directement dans un onglet comme interface : c'est une iframe/Worker d'exécution. La page hôte crée elle-même l'iframe `#runnerFrame` avec `sandbox="allow-scripts allow-same-origin"` et `referrerpolicy="no-referrer"`.

### Utilisation de la démonstration

1. Attendre `Connection: Connected to isolated Runner`.
2. Le script par défaut installe un listener `click` sur `#add-button`, modifie `#status` (`textContent` et `classList`) et `#summary` (`classList.remove/toggle`, `textContent`).
3. **Run** crée un runtime/contexte QuickJS neuf et un DOM virtuel neuf, exécute le script, puis affiche le snapshot assaini dans l'aperçu `sandbox=""`.
4. **Trigger click on #add-button (virtual DOM)** est un bouton de confiance de l'hôte, hors aperçu : il envoie un événement `click` contrôlé au moteur ; le snapshot mis à jour est rerendu dans l'aperçu. Cliquer dans l'aperçu lui-même ne déclenche rien (aucun script n'y est autorisé).
5. **Stop** demande l'arrêt d'une exécution en cours ; la page Runner, restée réactive, termine le Worker et en démarre un nouveau pour l'exécution suivante.

## Ce que démontre le prototype

- **Exécution isolée :** variables, types, conditions, fonctions, tableaux, objets, exceptions, microtâches `Promise` bornées ; code invité exécuté par l'API C de QuickJS (`context.evalCode`), jamais par le `eval()`/`new Function()` de la page hôte.
- **Origine distincte :** hôte `http://127.0.0.1:8790` (marqueurs synthétiques `localStorage`, `sessionStorage`, IndexedDB) et Runner `http://localhost:8791` (aucun stockage, aucun secret). Le Runner ne peut pas lire le DOM/stockage de l'hôte ; le code apprenant ne voit aucune API navigateur.
- **Sandbox et CSP :** iframe Runner `sandbox="allow-scripts allow-same-origin"` sur sa propre origine (pas celle de l'hôte), sans navigation top/popups/formulaires/téléchargements ; CSP Runner `default-src 'none'; script-src 'self' 'wasm-unsafe-eval'; worker-src 'self'; connect-src 'self'; frame-ancestors <host>; base-uri 'none'; form-action 'none'`, sans `'unsafe-eval'`, appliquée aussi aux réponses des scripts Worker ; CSP hôte `script-src 'self'`, `frame-src <runner>`, `frame-ancestors 'none'`.
- **MessageChannel :** handshake `hello`/`ready`/`connect` sur `window.postMessage` avec vérification d'origine et de source, puis **port dédié** (`MessageChannel`) pour toutes les commandes/résultats ; les messages `window` ultérieurs sont ignorés. Les messages malformés, versions inconnues, clés supplémentaires, tailles excessives, ids invalides/dupliqués/obsolètes, événements sans session et messages `busy` sont rejetés ou ignorés.
- **Durcissement 01 (protocole) :** les identifiants de Run et d'événement sont mémorisés par la page Runner dans des fenêtres bornées (128 chacun, FIFO ; `duplicate-run-id`, `duplicate-event-id`) ; un événement rejoué ne modifie pas le DOM virtuel une seconde fois. L'historique des rejets de l'hôte est borné (50, compteur `totalRejections`) ; les résultats tardifs/anciens et d'anciennes générations de Worker sont ignorés ; le rechargement de l'iframe Runner est détecté par l'hôte, la commande en attente est terminée en `runner_error`, puis le handshake/MessageChannel est rétabli. L'historique de rejeu est en mémoire et expiré avec la page Runner (FIFO après 128 ids, remis à zéro au rechargement) : ce n'est pas une garantie inter-sessions/inter-onglets.
- **Durcissement 01 / Contrat d'exécution 01 (exceptions/diagnostics) :** la présence d'une exception est distincte de la valeur transportée : `throw 0`, `false`, `""`, `undefined`, `null`, `NaN` (exécution initiale ou callback `click`) ne produisent jamais `ok` et donnent `UncaughtValueError` avec type/valeur bornés. Les rejets de promesses non gérés issus de l'API `Promise`/microtâches standard donnent `UnhandledRejectionError` (les rejets interceptés par `.catch`/`try/catch`/`await` restent `ok`). Le suivi conserve au plus 4 motifs inspectés ; au-delà, les rejets en débordement sont comptés exactement (drapeau « handled » par promesse) et, s'il en reste un seul non géré, le run produit une erreur explicite `UnhandledRejectionError`/`UnhandledRejectionLimitError` (« tracking capacity exceeded … not inspected … cannot be reported as success ») — jamais un `ok` trompeur. Si les 5 (ou 6) promesses sont finalement toutes gérées dans la même exécution, le run réussit. Les diagnostics ne passent plus par une sérialisation générique d'objet QuickJS : le bootstrap extrait uniquement les propriétés de données propres `name`/`message`/`stack` (longueurs bornées, sans getters, `toJSON`, `toString`, parcours d'objets, cycles ni prototypes pollués ; une inspection de Proxy est plafonnée à 50 ms) ; les handles QuickJS sont libérés sur les chemins succès/erreur/interruption.
- **Nouveau contexte par lancement :** aucun état global, aucune variable, aucun listener, aucune mutation DOM ni pollution de prototype ne survit d'un **Run** au suivant.
- **DOM virtuel minimal :** `document.querySelector()` (`#id`, `.class`, `tag`, `tag#id`, `tag.class`), `textContent`, `classList.add/remove/toggle/contains`, `addEventListener('click', handler)` ; événement `click` contrôlé. Les API non supportées lèvent des erreurs `UnsupportedApiError`/`UnsupportedSelectorError`/`UnsupportedEventError`/`TypeError`/`DomLimitError` explicites.
- **Console typée bornée :** `console.log` avec types `string`, `number` (y compris `NaN`/`Infinity` comme chaînes), `boolean`, `null`, `undefined`, et marqueurs bornés pour `object`/`function`/`symbol`/`bigint` ; chaînes tronquées à 500 caractères ; limites 100 entrées / 12 000 caractères.
- **Limites et interruption :** timeout interne QuickJS 1 000 ms via `setInterruptHandler`, mémoire 8 MiB (`setMemoryLimit`), pile 128 KiB (`setMaxStackSize`), code 12 000 caractères, 300 opérations DOM, 1 000 appels hôte, 250 microtâches, historiques d'ids 128/128, rejets hôte 50 ; watchdog externe de la page Runner à `timeoutMs + 600 ms = 1 600 ms` qui peut appeler `worker.terminate()` depuis un contexte resté réactif ; nouvel Worker après arrêt/watchdog. Un snapshot sérialisé qui dépasserait 12 000 caractères produit un `DomLimitError` contrôlé (statut `dom_limit`) au lieu d'un résultat invalide ; le texte agrégé des éléments est admis jusqu'à 8 000 caractères (racine + feuilles, chaque écriture `textContent` restant plafonnée à 2 000).
- **Aperçu sans script :** snapshot sérialisé/échappé (tags `main/h1/p/button` et attributs `id/class/type` uniquement), revérifié par l'hôte, injecté dans `<iframe sandbox="">` avec CSP interne `script-src 'none'` ; `textContent` malveillant reste du texte inerte.

## Structure

```
prototypes/atlas-js-isolation-poc/
  README.md
  serve.py                     # serveur local deux origines, en-têtes CSP/sécurité
  shared/protocol.mjs          # constantes LIMITS, validateurs stricts (hôte ↔ Runner)
  host/
    index.html, host.css, host.js   # hôte synthétique (tient lieu d'Academy), UI, marqueurs, hook ?test=1
  runner/
    index.html, runner.js      # page Runner d'origine distincte, handshake + MessageChannel + watchdog Worker
    worker.js                  # Worker dédié : QuickJS-WASM, pont primitives, limites, événements, microtâches
    virtual-dom.mjs            # modèle DOM virtuel côté hôte Worker + sérialiseur échappé
    guest-bootstrap.mjs        # prélude invité : capture le pont dans une closure, supprime les globals hôte, expose document/console
    csp-probe-worker.js        # Worker de test uniquement : vérifie que la CSP Worker bloque fetch externe
    vendor/quickjs/            # dépendances vendorisées + manifest.json (hashes, licences, provenance)
  tests/
    vendor.test.mjs            # tests Node : provenance/hashes/licences, absence eval/new Function/CDN, CSP
    hardening.test.mjs         # tests Node : validateurs protocole, absence context.dump, hooks de rejeu/bornes
    test_poc.py                # tests Playwright POC 01 (12 tests × 3 moteurs)
    test_hardening.py          # tests Playwright durcissement JS-001/JS-002/JS-003 + campagne de robustesse
    test_execution_contract.py # tests Playwright contrat d'exécution : JS-005 overflow, surface synchrone+clic, SHA servi
    test_concurrency.py        # essais bornés 1/2/4 onglets (JS-004 / R13) + métriques JSONL
    poc_support.py             # helpers partagés des nouvelles suites
    conftest.py                # instance Playwright unique par session pytest
```

## Dépendances vendorisées

- `quickjs-emscripten-core@0.32.0` (MIT), `@jitl/quickjs-wasmfile-release-sync@0.32.0` (MIT), `@jitl/quickjs-ffi-types@0.32.0` (MIT) — installés dans un préfixe temporaire avec `npm install --ignore-scripts --save-exact ...`, puis copiés localement. QuickJS amont : MIT (Fabrice Bellard/Charlie Gordon).
- Trois imports nus (bare specifiers) ont été réécrits en imports relatifs pour fonctionner sans bundler/CDN dans le navigateur : voir `runner/vendor/quickjs/manifest.json` (`modifications`, hashes amont/vendorisés, tailles).
- **Total vendorisé : 581 152 octets** pour 13 fichiers, dont `emscripten-module.wasm` **503 134 octets** ; les fichiers effectivement chargés à l'exécution sont listés dans le rapport. Aucun `.map`, aucun build CommonJS/debug/asyncify, aucun CDN à l'exécution.
- `quickjs-emscripten` se déclare non audité et en version `< 1.0` : ce prototype n'est pas une validation de sécurité définitive.

## Tests

Depuis la racine du dépôt, avec le Python du venv du projet (Playwright installé) :

```powershell
# Tests Node statiques/préventifs (provenance, licences, absence eval/new Function/CDN, CSP, protocole)
node --test prototypes/atlas-js-isolation-poc/tests/vendor.test.mjs prototypes/atlas-js-isolation-poc/tests/hardening.test.mjs

# Tests navigateur réels (Chromium, Firefox, WebKit Playwright — pas Safari physique)
$env:PY_BROWSERS = 'chromium,firefox,webkit'
python -m pytest prototypes/atlas-js-isolation-poc/tests/test_poc.py -q -rs
python -m pytest prototypes/atlas-js-isolation-poc/tests/test_hardening.py prototypes/atlas-js-isolation-poc/tests/test_execution_contract.py prototypes/atlas-js-isolation-poc/tests/test_concurrency.py -q -rs -s

# Mesures de performance POC 01 par moteur en JSONL (optionnel)
$env:POC_METRICS_PATH = 'ATLAS-JS-ISOLATION-POC-01-logs/poc-metrics.jsonl'
python -m pytest prototypes/atlas-js-isolation-poc/tests/test_poc.py -q -rs

# Mesures de concurrence 1/2/4 onglets en JSONL (optionnel)
$env:POC_CONCURRENCY_LOG = 'ATLAS-JS-ISOLATION-HARDENING-01-logs/hardening-concurrency.jsonl'
python -m pytest prototypes/atlas-js-isolation-poc/tests/test_concurrency.py -q -rs -s
python -m pytest prototypes/atlas-js-isolation-poc/tests/test_poc.py prototypes/atlas-js-isolation-poc/tests/test_hardening.py prototypes/atlas-js-isolation-poc/tests/test_execution_contract.py prototypes/atlas-js-isolation-poc/tests/test_concurrency.py -q -rs
```

Les tests navigateur utilisent des ports libres (`serve.start(0, 0)`), des contextes de navigateur neufs et uniquement des marqueurs synthétiques (`SYNTHETIC_ACADEMY_MARKER_DO_NOT_USE_REAL_DATA`, `SYNTHETIC_PYTHON_MARKER_DO_NOT_USE_REAL_DATA`, `SYNTHETIC_SESSION_MARKER_DO_NOT_USE_REAL_DATA`).

## Limites connues (honnêtes)

- **Pas de sécurité absolue :** QuickJS-WASM, le pont hôte, le navigateur, la CSP et le sandbox sont des couches de défense en profondeur ; `quickjs-emscripten` n'est pas audité en amont ; aucune garantie contre une faille 0-day ou une erreur de configuration n'est revendiquée.
- **Pas de DOM navigateur réel :** le DOM est un fixture virtuel fixe (`main`, `h1`, `p`, `button`), sans layout/CSSOM, sans `innerHTML`, sans formulaires, sans API réseau/stockage/timers/async macrotasks/DevTools. Les événements sont uniquement des clics synthétiques sur `#add-button`. Un clic remonte vers les parents (D-329) ; il n'y a pas de phase de capture.
- **Limite mémoire non synchrone :** une allocation volumineuse directe renvoie rapidement `memory` (`MemoryLimitError`), mais une allocation incrémentale avec pression GC peut dépasser le délai interne avant que QuickJS ne signale OOM ; le watchdog externe termine alors le Worker (`WorkerWatchdogError`, statut `timeout`) à 1 600 ms. Le prochain Run repart dans un Worker/runtime neuf.
- **Le Worker n'est pas le seul stockage :** la mémoire du Worker n'a pas de plafond OS absolu ; un bug hors du runtime invité pourrait encore presser le navigateur.
- **Microtâches :** seules les microtâches `Promise` sont drainées (limite 250) ; `setTimeout`/`setInterval` et les opérations async navigateur ne sont pas exposés.
- **Rejets de promesses — limite connue :** le suivi des rejets non gérés est une façade `Promise` en JavaScript invité (elle intercepte `new Promise`, `Promise.resolve/reject/all/race/allSettled/any`, `.then/.catch/.finally` et `await`) bornée à 4 motifs inspectés ; au-delà, le débordement est compté exactement et produit un non-succès explicite tant qu'un rejet reste non géré. Une promesse rejetée créée par une fonction `async` puis **abandonnée sans `.then`, `.catch` ni `await`** n'est pas observée par cette façade (pas de hook de rejet dans le binding `quickjs-emscripten` épinglé) ; de même, un objet `Promise` reconstruit hors façade n'est pas suivi. Le résultat est alors **indéterminé** : un `ok` expérimental ne démontre pas l'absence de rejet et ne peut jamais servir de preuve pédagogique. Voir `EXECUTION-CONTRACT.md` §3–4 pour les conditions d'une future évaluation asynchrone (hook moteur ou validateur de bytecode ; pas de regex ni de nouvelle dépendance en 01).
- **Historiques de rejeu :** fenêtres FIFO de 128 identifiants de Run et 128 identifiants d'événement par document Runner, en mémoire ; après expiration l'ancien identifiant redevient acceptable, et un rechargement du Runner remet l'historique à zéro. Ce n'est pas une garantie distribuée/inter-onglets/inter-redémarrages.
- **Durcissement des diagnostics :** l'extraction des erreurs évite toute sérialisation générique d'objet apprenant et n'invoque ni getters ni `toJSON`/`toString`/`valueOf` ; un `Proxy` peut néanmoins recevoir les trois sondes `getOwnPropertyDescriptor` fixes (bornées par le budget d'inspection de 50 ms et le watchdog Worker). Les propriétés héritées et prototypes modifiés ne sont pas utilisés pour le nom/message/stack.
- **WebKit Playwright ≠ Safari physique**, et aucun test mobile physique, lecteur d'écran réel ou hébergement public n'est réalisé ici. Les essais de concurrence utilisent un contexte Playwright neuf (profil temporaire) avec 1, 2 ou 4 onglets, sans données personnelles et sans saturation prolongée de la machine.
- **Coût :** 0 € supplémentaire ; aucune ressource Cloudflare, aucun service payant, aucune télémétrie.

Voir le rapport `ATLAS-JS-ISOLATION-POC-01-REPORT.md` (racine) pour la conception et `ATLAS-JS-ISOLATION-HARDENING-01-REPORT.md` pour la revue de durcissement (matrices R1–R13 et JS-001 à JS-004, preuves avant/après, limites et instructions de reproduction).
