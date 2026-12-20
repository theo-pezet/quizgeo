# ATLAS JS EVALUATION CONTRACT 01 — `atlas-js-evaluation@1`

**Statut :** contrat expérimental local, hors artefacts déployables Academy, hors curriculum durable. **Pas une validation pédagogique définitive, pas un crédit de compétence, pas une preuve de passeport, pas une certification infalsifiable.** Ce document est la référence du contrat ; voir `ATLAS-JS-EVALUATION-01-REPORT.md` (racine, livrable de mission) pour les preuves et limites d'exécution.
**Version du contrat :** `atlas-js-evaluation@1` (2026-12-20).
**Version du référentiel pilote :** `atlas-js-evaluation-pilot@1` (3 exercices pilotes expérimentaux, hors curriculum).
**Valideur de sous-ensemble synchrone :** `atlas-js-sync-subset@1` (`shared/js-subset.mjs`, source interne sans dépendance externe).
**Contrat d'exécution sous-jacent conservé :** `atlas-js-execution-contract@1` (`EXECUTION-CONTRACT.md`), inchangé pour l'exécution libre du workspace.

## 1. LOT A — Architecture : distinguer exécution, évaluation et preuve

| Notion | Où elle vit | Ce qu'elle produit | Ce qu'elle n'est pas |
|---|---|---|---|
| **Exécution libre** (`Run`, clic contrôlé) | Workspace ATLAS + Runner QuickJS-WASM isolé, `atlas-js-execution-contract@1` | Diagnostics techniques bornés (statut, console typée, snapshot, erreur, timings) | Une évaluation pédagogique, un crédit ou une preuve |
| **Évaluation d'une solution** (`Run tests`) | Correcteur hôte de confiance (`academy/atlas/js-evaluation.mjs`) + commande isolée `evaluate` du Runner, `atlas-js-evaluation@1` | Résultat pédagogique pilote calculé côté Academy + résultats individuels des tests | Une activité du curriculum durable, une écriture de preuve ou un badge de maîtrise |
| **Tests pédagogiques** | Scénarios déclarés dans le référentiel pilote hôte (`ATLAS_JS_PILOTS`) | Un résultat individuel `passed` / `failed` / `not-evaluated` avec attendu, obtenu, explication et détail technique borné | Une note libre, une inspection du code source par l'apprenant ou un test exécuté dans l'aperçu |
| **Résultat technique** | Réponse bornée du Worker/Worker Runner : `validation`, `status`, `observation`, `domReadings`, `snapshotHtml`, `console`, `error`, `timings` | Des faits d'exécution/d'observation bornés | Une réussite pédagogique : **le statut technique `ok` ne suffit jamais** |
| **Résultat pédagogique** | Comparaison hôte de chaque observation technique aux valeurs attendues du référentiel pilote | `passed` seulement si tous les tests requis sont `passed` ; `failed` si au moins un test in-scope échoue ; `not-evaluated` si un test est hors périmètre/indéterminé/technique | Une attribution durable : aucun crédit, aucun passeport, aucune sauvegarde |
| **Hors périmètre ou indéterminé** | Validation syntaxique structurée + erreurs/timeout/arrêt/erreur Runner/protocole | État explicite `not-evaluated` (code de raison : `out-of-scope`, `syntax-error`, `code-too-large`, `timeout`, `stopped`, `runner_error`, `protocol`, `technical`…) | Un échec pédagogique ordinaire ou une réussite partielle |

**Contrôle des attendus et de la notation :** les valeurs attendues, les règles de comparaison et la décision finale sont définies dans `ATLAS_JS_PILOTS` et `evaluateAtlasJsScenario()` sur l'origine Academy. **Elles ne sont jamais envoyées au Worker, au Runner, à QuickJS ni au code apprenant.** Le Worker reçoit uniquement le code, un nom d'entrée allowlisté, des arguments JSON bornés, une liste de cibles de clics/observations et, pour l'exercice DOM, le modèle de document validé. La réponse du Worker est revalidée strictement par le client puis comparée par le correcteur hôte ; les lectures DOM sont en plus recoupées par l'hôte avec le snapshot ré-assaini par les sanitizers ATLAS.

## 2. LOT B — Contrat synchrone exécutoire

### 2.1 Pourquoi une simple expression régulière ou liste noire est insuffisante

Une regex ou une liste de mots-clés (`async`, `await`, `Promise`, `eval`, `Function`…) est contournable par commentaires, chaînes, propriétés calculées, alias, accès indirect, Unicode/échappements ou constructions futures. Elle ne définit pas une grammaire fermée et ne permet pas de distinguer une balise/identifiant d'un mot-clé. Elle n'est **pas** utilisée comme frontière de sécurité dans ce contrat.

### 2.2 Options examinées

1. **Profil moteur restreint seul** : le binding QuickJS-WASM épinglé permet de créer un contexte avec des intrinsics désactivés. Une sonde locale montre que `{ Promise: false }` rend `Promise` indisponible (`typeof Promise === "undefined"`) tout en laissant `evalCode` fonctionnel, et que `DefaultIntrinsics.Eval = false` fait échouer `evalCode` lui-même (« eval is not supported ») dans ce binding. Le rapport EXECUTION CONTRACT 01 avait de plus montré qu'une fonction `async` peut provoquer un abort WASM à la destruction du runtime lorsque `Promise` est désactivé. Le profil seul n'est donc **pas** une frontière déterministe pour rejeter `async`/`await`/générateurs avant exécution.
2. **Validation syntaxique structurée à partir d'un AST avec sous-ensemble autorisé explicite (retenue)** : un analyseur lexical + parseur + analyseur de portée dédié (`shared/js-subset.mjs`, contrat interne `atlas-js-sync-subset@1`, **sans aucune dépendance externe ajoutée**) accepte explicitement une grammaire synchrone fermée et rejette tout le reste **avant** de créer un runtime QuickJS. Il est complété par un profil moteur et un verrouillage d'exécution en défense en profondeur (§2.4).
3. **Autre mécanisme** : le binding expose `compileOnly` (compilation QuickJS seule), mais aucun désassembleur/validateur de bytecode n'est disponible dans le périmètre sans nouvelle dépendance ou modification du moteur ; cette voie n'est pas retenue ici. Une validation future par bytecode instrumenté ou un profileur moteur modifié exigerait une décision technique et une revue dédiées.

**Dépendance de parsing :** aucune dépendance npm/CDN/licence tierce n'est ajoutée. Le valideur est un fichier source interne (`prototypes/atlas-js-isolation-poc/shared/js-subset.mjs`), servi sur l'origine Runner sous `/shared/js-subset.mjs`, importé par le Worker de confiance et testé en Node. Version du langage accepté : `atlas-js-sync-subset@1` ; taille/empreinte du fichier dans le rapport de mission.

### 2.3 Sous-ensemble accepté par `atlas-js-sync-subset@1`

- **Programme** : suite d'instructions ; `return` uniquement dans une fonction ; `break`/`continue` uniquement dans une boucle ; pas de labels.
- **Déclarations** : `var`/`let`/`const` avec identifiants simples (pas de déstructuration), déclarations de fonction non-async/non-génératrices, expressions de fonction nommées ou anonymes ; paramètres simples uniques (pas de défaut/repos/déstructuration).
- **Instructions** : blocs `{}`, `if/else`, `while`, `do...while`, `for` classique, `for...of`, `try/catch/finally`, `throw`, `return`, `break`, `continue`, instruction vide, instruction d'expression.
- **Expressions** : nombres décimaux (pas d'hex/octal/binaire/BigInt/séparateurs), chaînes `'...'`/`"..."` (échappements simples, `\xHH`, `\uHHHH` ; pas de templates), `true`/`false`/`null`, identifiants, tableaux et objets littéraux à clés explicites `key: value` (pas de shorthand/méthode/computed/spread), appels, accès membre `.prop` et `[expr]`, `typeof`, `! - +`, `++/--`, `+ - * / %`, comparaisons `== != === !== < <= > >=`, `&& ||`, ternaire `?:`, affectations `= += -= *= /= %=`.
- **Identifiants globaux libres autorisés** (allowlist explicite) : `undefined`, `NaN`, `Infinity`, `isNaN`, `isFinite`, `parseInt`, `parseFloat`, `Object`, `Array`, `String`, `Number`, `Boolean`, `Math`, `JSON`, `Error`, `TypeError`, `RangeError`, `SyntaxError`, `ReferenceError`, `EvalError`, `URIError`, `console`, `document`. Tout autre identifiant libre (ex. `process`, `missingGlobal`) est rejeté.
- **Interdits structurels (rejet `out-of-scope`)** : `async`, `await`, fonctions `async`/générateurs/`yield`, `Promise` et toute API asynchrone, `eval`, `Function`/`new Function`, constructeurs/`new`, `class`/`extends`/`super`/`this`, `import`/`export`, littéraux regex/template, fonctions fléchées `=>`, déstructuration/repos/défaut, spread, optional chaining `?.`, nullish `??`, exponentiation `**`, opérateur virgule, `switch`/`case`, `with`, `delete`, `debugger`, `for...in`, `for await`, noms de propriété interdits (`constructor`, `__proto__`, `prototype`, `caller`, `callee`, `arguments`) — y compris sous forme de chaîne échappée Unicode décodée — identifiants internes réservés `__atlas*`, noms de liaison interdits (globaux autorisés, noms dangereux, réservés), clés d'objet `__proto__`/interdites.
- **Bornes structurelles** : 12 000 caractères de code, 3 000 jetons, 2 000 nœuds AST, profondeur d'imbrication 64 (rejet `code-too-large`). Les erreurs de syntaxe renvoient `syntax-error` avec ligne/colonne ; toute construction reconnue hors sous-ensemble renvoie `out-of-scope` avec ligne/colonne. Le code rejeté n'est jamais exécuté.

### 2.4 Profil d'exécution d'évaluation (défense en profondeur)

Pour chaque scénario, le Worker crée un **nouveau runtime QuickJS et un nouveau contexte** avec :

- intrinsics `{ ...DefaultIntrinsics, Promise: false, Proxy: false }` : `Promise` et `Proxy` sont absents du contexte d'évaluation ;
- bootstrap invité existant inchangé dans son comportement libre (la façade Promise n'est installée que si un `Promise` natif existe ; en évaluation, `Promise` est absent) ;
- préambule de verrouillage de confiance évalué **après** le bootstrap et **avant** le code apprenant : `globalThis.eval` supprimé, `globalThis.Function` supprimé, `Function.prototype.constructor` supprimé (donc toute chaîne `f.constructor.constructor` / `({}).constructor.constructor` est neutralisée), sans casser `context.evalCode` du binding pour le wrapper de confiance ;
- wrapper de confiance généré par le Worker : `(function(){"use strict";var __atlas_parse=JSON.parse;var __atlas_args=__atlas_parse("<args JSON>");<code apprenant>\nreturn <entry>(__atlas_args[0], …);\n})()`. Les noms locaux `__atlas*` sont réservés par le validateur ; les arguments sont parsés avec `JSON.parse` natif capturé avant le code apprenant ; aucun attendu n'est présent dans ce wrapper ; le résultat est lu par l'API C de QuickJS (`typeof`/getNumber/getString, jamais de sérialisation générique du code apprenant). **Conséquence documentée :** le code évalué s'exécute dans une fonction `"use strict"` (les affectations à un nom non déclaré lèvent une `ReferenceError`, contrairement au mode libre non strict du workspace) ; les fonctions déclarées au niveau supérieur du code apprenant restent accessibles au wrapper sur la même portée lexicale.
- limites QuickJS existantes : 8 MiB mémoire, 128 KiB pile, 1 000 ms (wrapper + clics), 300 opérations DOM, 1 000 appels hôte, 100 entrées console, 20 listeners, snapshot 12 000 caractères ; watchdog Worker 1 600 ms et watchdog hôte 5 000 ms ; nouveau Worker/contexte après erreur/timeout/Stop.

**Pourquoi la file de microtâches vide n'est pas la preuve :** le Worker draine encore les jobs en attente par prudence, mais la garantie de synchronie vient de la **grammaire fermée + profil moteur/verrouillage** : `async`/`await`/générateurs/`Promise` ne peuvent pas être validés, `Promise`/`Proxy` n'existent pas dans le contexte d'évaluation, `eval`/`Function` sont neutralisés. Un contexte d'évaluation peut toujours contenir du code synchrone hostile (boucle infinie, allocation, mutation de prototypes) : il reste borné par les limites/watchdogs et ne peut ni accéder au réseau/stockage ni falsifier le correcteur hôte.

### 2.5 Limites explicites du contrat synchrone

- Le valideur est un analyseur de confiance écrit pour ce sous-ensemble ; il n'est pas une preuve formelle d'équivalence avec la spécification ECMAScript ni un audit de sécurité exhaustif. Toute évolution de grammaire doit être revue et testée avec des cas adverses.
- Les accès calculés dynamiques (`obj[expr]`) restent autorisés pour les tableaux/objets ; le verrouillage runtime retire `eval`/`Function`/`Promise` et le correcteur n'utilise jamais les prototypes modifiés par le code apprenant. Un accès dynamique ne peut donc pas compiler de code ni créer de promesse.
- `new`, `class`, `async`, `await`, `Promise`, littéraux regex/template, flèches et déstructuration sont hors sous-ensemble évalué : ils produisent un état explicite **non évalué**, jamais une réussite. Le contrat n'étend pas la façade Promise et n'ajoute aucun parseur tiers.

## 3. LOT C — Trois exercices pilotes expérimentaux (hors curriculum)

Référentiel : `atlas-js-evaluation-pilot@1` dans `academy/atlas/js-evaluation.mjs`. Aucun ajout à `ATLAS_SKILLS` (12) / `ATLAS_WORK_ITEMS` (14) / référentiels d'évaluation du curriculum ; aucun stockage, aucune preuve, aucun format de sauvegarde modifié.

### Exercice pilote 1 — Indicateur e-commerce (`pilot-revenue`, mode retour)

**Énoncé :** écrire `function computeRevenue(price, quantity)` retournant le chiffre d'affaires numérique `price * quantity` (entrées numériques non négatives ; pas d'arrondi/formatage requis).
**Comparaison :** nombre fini strictement égal (`===`) à la valeur attendue ; tout autre type/valeur échoue le test.

| Scénario | `args` (price, quantity) | Attendu |
|---|---|---|
| `standard` — Commande standard | `[12.5, 4]` | `50` |
| `zero-quantity` — Quantité nulle | `[19.5, 0]` | `0` |
| `zero-price` — Prix nul | `[0, 7]` | `0` |
| `decimal-price` — Prix décimal | `[2.5, 3]` | `7.5` |
| `large-order` — Grande commande | `[100, 100]` | `10000` |

Code de départ : `function computeRevenue(price, quantity) { return 0; }` (échoue, partiel sur les zéros).

### Exercice pilote 2 — Traitement d'une collection (`pilot-cart-total`, mode retour)

**Énoncé :** écrire `function cartTotal(items)` retournant la somme numérique des `item.price * item.quantity` d'un tableau d'articles `{ price, quantity }` ; un panier vide vaut `0`.
**Comparaison :** nombre fini strictement égal (`===`) à la valeur attendue.

| Scénario | `args` (`items`) | Attendu |
|---|---|---|
| `two-items` — Deux articles | `[[{price:12.5,quantity:2},{price:5,quantity:3}]]` | `40` |
| `empty-cart` — Panier vide | `[[]]` | `0` |
| `single-item` — Article unique | `[[{price:7,quantity:4}]]` | `28` |
| `zero-quantity-item` — Article à quantité nulle | `[[{price:9,quantity:0},{price:2.5,quantity:2}]]` | `5` |
| `three-items` — Trois articles | `[[{price:1.5,quantity:2},{price:2.5,quantity:2},{price:3,quantity:3}]]` | `17` |

Code de départ : `function cartTotal(items) { return 0; }` (partiel : seul le panier vide passe).

### Exercice pilote 3 — Interaction DOM (`pilot-dom-counter`, mode DOM, script sans entrée)

**Énoncé :** sur le document ATLAS intégré Harbor & Pine (inchangé, sous-ensemble HTML ATLAS sanitisé), écrire un script qui ajoute un écouteur `click` sur `#add-item` ; à chaque clic, `#qty` affiche le nombre de clics (texte) et `#cart-total` affiche `'Total: ' + (clics * 40) + ' €'`. Avant tout clic : `#qty` vaut `'0'` et `#cart-total` vaut `'Total: 0 €'`.
**Comparaison :** pour chaque scénario, lectures DOM attendues `qty` et `cart-total` exactement égales aux textes attendus ; le Worker exécute les clics contrôlés listés sur `#add-item` dans un DOM virtuel neuf, l'hôte recoupe les lectures avec le snapshot sanitisé et l'aperçu sandboxé affiche le snapshot.

| Scénario | Clics contrôlés | Attendu `qty` | Attendu `cart-total` |
|---|---|---|---|
| `zero-clicks` — Avant tout clic | `[]` | `"0"` | `"Total: 0 €"` |
| `one-click` — Un clic | `["add-item"]` | `"1"` | `"Total: 40 €"` |
| `three-clicks` — Trois clics | `["add-item","add-item","add-item"]` | `"3"` | `"Total: 120 €"` |

Code de départ : écouteur vide sur `#add-item` (échoue les scénarios à clics, passe le zéro-clic).

## 4. LOT D — Intégrité de l'évaluation

| Exigence | Garantie mise en œuvre | Test/permission |
|---|---|---|
| Chaque scénario utilise un contexte propre | Chaque commande `evaluate` appelle `disposeActiveSession()`, crée un nouveau runtime QuickJS, un nouveau contexte (profil évaluation), un nouveau DOM virtuel et un nouveau jeu de listeners, puis détruit tout en fin de scénario ; aucun scénario ne crée de session libre `activeSession` réutilisable. | Test navigateur de pollution `Object.prototype.leakMarker` + `Number.prototype.valueOf` : 5/5 passent uniquement si chaque scénario repart d'un contexte neuf ; tests Node/browser. |
| Entrées variées / résultats attendus | 5 scénarios pour pilotes 1 et 2 (dont zéros, vide, décimal, grand) ; 3 scénarios pour pilote 3 (0, 1, 3 clics). | `js-evaluation.test.mjs`, tests navigateur. |
| Valeur codée en dur insuffisante | Une constante unique (`return 50`, `return 40`, `return 0`) ne passe que les scénarios coïncidant avec elle ; les autres échouent, résultat global `failed`. | Tests navigateur hardcodé/partiel pilotes 1/2/3. **Limite :** une table de correspondance codant tou(te)s les entrées documentées pourrait satisfaire ces tests publics déterministes ; ce n'est pas une certification infalsifiable, et aucun crédit durable n'est attribué. |
| Message console imitant une réussite | La console est collectée comme diagnostic borné ; le correcteur note uniquement `observation`/`domReadings` revalidés. `console.log('PASS')` n'influence jamais la comparaison. | Test navigateur `fake_console` + test Node `fakeConsole`. |
| Exception / interruption / erreur ne valide rien | Exception apprenante (`status:error`) → test `failed` avec explication ; timeout/Stop/limite/erreur Runner/protocole → `not-evaluated` ; jamais `passed`. | Tests Node + navigateur (throw, timeout, Stop). |
| Modification des prototypes ne falsifie pas le correcteur | Les observations sont lues via l'API C QuickJS (type/valeur brute) ou le DOM virtuel hôte ; le wrapper capture `JSON.parse` avant le code apprenant ; les attendus/notations sont dans le module hôte hors QuickJS ; le snapshot/lectures DOM sont ré-assainis/recoupés côté hôte. | Tests Node/navigateur : mutation `Number.prototype.valueOf` retournant 50 avec retour 0 → échec 0 observé ; `Object.prototype` pollution avec marqueur inter-scénarios ; computed `constructor` neutralisé. |
| Données du correcteur non modifiables depuis l'apprenant | Les attendus ne quittent jamais l'hôte ; le Worker ne reçoit que code/entrée/args/cibles/doc ; l'iframe Runner est sur une origine distincte et le code apprenant n'a ni réseau, ni stockage, ni accès parent, ni DOM réel, ni `eval`/`Function`/`Promise`. | Tests existants d'isolation + tests `js-evaluation` ; contraintes CSP inchangées. |
| Types et valeurs bornés | Protocole strict : args JSON bornés (16 args, profondeur 6, 512 nœuds, chaînes 1 000), entrée allowlistée, clics ≤12, observations ≤8, observation typée bornée (string 1 000, marqueurs 64), lectures DOM ≤2 000, console/snapshot/erreurs/timings bornés ; client et Runner revalident les formes exactes. | Tests Node protocole/client + tests navigateur. |
| Résultats obsolètes rejetés | Résolutions liées à `inputRevision` + code + pilote ; toute édition efface immédiatement résultat/aperçu et invalide ; réponse arrivant après changement de code pendant l'exécution est écartée ; changement de pilote efface le résultat ; Reset/Stop/leave nettoient le client/session. | Tests navigateur stale/edit/pilot change/change pendant exécution/Stop. |
| Constructions hors périmètre non évaluées | Validateur AST avant tout runtime : `status:"out_of_scope"`, `validation.code` (`out-of-scope`, `syntax-error`, `code-too-large`), tous les tests affichés `not-evaluated` ; aucun code rejeté n'est exécuté. | Tests Node (liste étendue) + navigateur (async, Promise, eval, Function, constructor, globalThis, syntax error). |
| Pas de certification infalsifiable revendiquée | Copie et UI rappellent « local experimental pilot only, no skill credit, no passport entry, no saved code » ; aucun badge de maîtrise, aucun crédit, aucune sauvegarde/passeport. | Tests navigateur d'absence de changement IndexedDB/stockages/passeport + test Node comptages curriculum. |

## 5. LOT E — Interface expérimentale `Run tests`

- **Commande distincte** : bouton `#atlasJsRunTests` (`data-action="atlas-js-run-tests"`, libellé `Run tests`) distinct de `#atlasJsRun` (`Run`). `Run` reste l'exécution libre `atlas-js-execution-contract@1` ; `Run tests` évalue le code courant contre le pilote sélectionné sous `atlas-js-evaluation@1`.
- **Sélecteur de pilote** : `#atlasJsPilot` (3 options), énoncé `#atlasJsPilotPrompt`, bouton `#atlasJsLoadStarter` pour charger le code de départ dans l'éditeur (mémoire uniquement, non exécuté, non sauvegardé).
- **Panneau « Evaluation tests »** : affiche systématiquement la version du contrat `atlas-js-evaluation@1` et du référentiel `atlas-js-evaluation-pilot@1` (`#atlasJsEvaluationVersion`), la mention « Pilot only · no credit », le statut global (`#atlasJsEvaluationOverall` `data-evaluation-status` = `passed`/`failed`/`not-evaluated`), le nombre de tests, l'explication, puis une liste `#atlasJsEvaluationTests` : un élément par test avec `data-test-status`, libellé `Passed`/`Failed`/`Not evaluated`, **attendu** (`Expected: …`), **obtenu** (`Obtained: …`), explication compréhensible et détail technique borné le cas échéant. Les constructions hors périmètre affichent explicitement `Not evaluated — outside the supported synchronous subset: …` (ou `syntax error`).
- **Aperçu** : pour le pilote DOM, l'aperçu sandboxé existant (`iframe sandbox=""`, CSP `script-src 'none'`) affiche le snapshot sanitisé du dernier scénario DOM exécuté et son statut (`pilot evaluation scenario "<id>"`), sans script apprenant ; l'utilisateur ne peut pas cliquer pour déclencher le code dans l'aperçu (les clics sont contrôlés par l'hôte).
- **Aucun badge de maîtrise, aucun crédit durable, aucune modification du passeport** : pas de nouvelle compétence, pas d'écriture IndexedDB/backup/passeport, pas de sauvegarde du code, du pilote ou des résultats ; les résultats sont en mémoire de l'onglet et effacés à l'édition/au changement de pilote/au Reset.

## 6. Validation et références

Les tests permanents sont : `academy/atlas/js-evaluation.test.mjs` (valideur AST, protocole, client, correcteur hôte, comptages curriculum) et les tests navigateur `test_evaluation_*` de `academy/tests/browser/test_atlas_js.py` (Chromium/Firefox/WebKit Playwright). Les résultats complets, logs et limites de validation figurent dans `ATLAS-JS-EVALUATION-01-REPORT.md`.
