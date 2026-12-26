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

**Révision EVALUATION REVIEW 01 (JS-EVAL-001) :** le lexer reconnaît désormais **tous** les fins de ligne ECMAScript (`LF`, `CRLF`, `CR`, `U+2028`, `U+2029`) : les commentaires de ligne se terminent à chacun d'eux, les numéros de ligne/colonne avancent sur chacun (CRLF = une seule fin de ligne) y compris dans les commentaires multilignes, et l'ASI/positions des diagnostics suivent QuickJS. Un commentaire de ligne `// ...` suivi de `async`, `Promise`, `await` ou toute construction hors sous-ensemble ne peut plus masquer le code au valideur. Les programmes synchrones légitimes sont acceptés avec n'importe quelle convention de fin de ligne. Sont également couverts : chaînes (U+2028/U+2029 bruts autorisés comme caractères de données depuis ES2019/QuickJS ; LF/CR bruts rejetés ; continuations `\` + fin de ligne rejetées `out-of-scope`), échappements, caractères NUL (autorisés dans chaînes/commentaires, rejetés comme jeton hors chaîne/commentaire, `\0`/`\x00`/`\u0000` supportés, octaux legacy rejetés), marqueur de commentaire HTML Annex B `<!--` rejeté structurellement `out-of-scope` (QuickJS pouvait commenter la fin de ligne), et erreurs de portée strictes (redéclarations lexicales, conflits var/lexical/paramètre/catch, fonctions de bloc lexicales non fuyantes, déclarations lexicales/fonctions en contexte mono-instruction rejetées) alignées sur le parsing strict de QuickJS.

- **Programme** : suite d'instructions ; `return` uniquement dans une fonction ; `break`/`continue` uniquement dans une boucle ; pas de labels.
- **Déclarations** : `var`/`let`/`const` avec identifiants simples (pas de déstructuration), déclarations de fonction non-async/non-génératrices, expressions de fonction nommées ou anonymes ; paramètres simples uniques (pas de défaut/repos/déstructuration).
- **Instructions** : blocs `{}`, `if/else`, `while`, `do...while`, `for` classique, `for...of`, `try/catch/finally`, `throw`, `return`, `break`, `continue`, instruction vide, instruction d'expression.
- **Expressions** : nombres décimaux (pas d'hex/octal/binaire/BigInt/séparateurs), chaînes `'...'`/`"..."` (échappements simples, `\xHH`, `\uHHHH` ; pas de templates), `true`/`false`/`null`, identifiants, tableaux et objets littéraux à clés explicites `key: value` (pas de shorthand/méthode/computed/spread), appels, accès membre `.prop` et `[expr]`, `typeof`, `! - +`, `++/--`, `+ - * / %`, comparaisons `== != === !== < <= > >=`, `&& ||`, ternaire `?:`, affectations `= += -= *= /= %=`.
- **Identifiants globaux libres autorisés** (allowlist explicite) : `undefined`, `NaN`, `Infinity`, `isNaN`, `isFinite`, `parseInt`, `parseFloat`, `Object`, `Array`, `String`, `Number`, `Boolean`, `Math`, `JSON`, `Error`, `TypeError`, `RangeError`, `SyntaxError`, `ReferenceError`, `EvalError`, `URIError`, `console`, `document`. Tout autre identifiant libre (ex. `process`, `missingGlobal`) est rejeté.
- **Interdits structurels (rejet `out-of-scope`)** : `async`, `await`, fonctions `async`/générateurs/`yield`, `Promise` et toute API asynchrone, `eval`, `Function`/`new Function`, constructeurs/`new`, `class`/`extends`/`super`/`this`, `import`/`export`, littéraux regex/template, fonctions fléchées `=>`, déstructuration/repos/défaut, spread, optional chaining `?.`, nullish `??`, exponentiation `**`, opérateur virgule, `switch`/`case`, `with`, `delete`, `debugger`, `for...in`, `for await`, noms de propriété interdits (`constructor`, `__proto__`, `prototype`, `caller`, `callee`, `arguments`) — y compris sous forme de chaîne échappée Unicode décodée — identifiants internes réservés `__atlas*`, noms de liaison interdits (globaux autorisés, noms dangereux, réservés), clés d'objet `__proto__`/interdites, marqueur HTML `<!--`.
- **Divergences volontairement plus restrictives que QuickJS (documentées, sans élargissement de frontière)** : espaces Unicode non-ASCII (BOM, NBSP, etc.), identifiants Unicode/échappés, nombres `.5`/`1.`/hex/octal/binaire/BigInt/séparateurs, templates/regex/flèches/`switch`/labels/opérateur virgule, continues de ligne dans chaînes, `typeof` d'un identifiant libre inconnu, commentaires HTML `-->` en début de ligne : rejetés par le valideur alors que QuickJS les accepte parfois. Aucune construction acceptée par le valideur ne produit un programme que QuickJS rejette au parsing dans la matrice auditée (voir rapport REVIEW 01).
- **Bornes structurelles** : 12 000 caractères de code, 3 000 jetons, 2 000 nœuds AST, profondeur d'imbrication 64 (rejet `code-too-large`). Les erreurs de syntaxe renvoient `syntax-error` avec ligne/colonne ; toute construction reconnue hors sous-ensemble renvoie `out-of-scope` avec ligne/colonne. Le code rejeté n'est jamais exécuté.

### 2.4 Profil d'exécution d'évaluation (défense en profondeur)

Pour chaque scénario, le Worker crée un **nouveau runtime QuickJS et un nouveau contexte** avec :

- intrinsics `{ ...DefaultIntrinsics, Promise: false, Proxy: false }` : `Promise` et `Proxy` sont absents du contexte d'évaluation ;
- bootstrap invité existant inchangé dans son comportement libre (la façade Promise n'est installée que si un `Promise` natif existe ; en évaluation, `Promise` est absent) ;
- préambule de verrouillage de confiance évalué **après** le bootstrap et **avant** le code apprenant : `globalThis.eval` supprimé, `globalThis.Function` supprimé, `Function.prototype.constructor` supprimé (donc toute chaîne `f.constructor.constructor` / `({}).constructor.constructor` est neutralisée), sans casser `context.evalCode` du binding pour le wrapper de confiance ;
- wrapper de confiance généré par le Worker : `(function(){"use strict";var __atlas_parse=JSON.parse;var __atlas_args=__atlas_parse("<args JSON>");<code apprenant>\nreturn <entry>(__atlas_args[0], …);\n})()`. Les noms locaux `__atlas*` sont réservés par le validateur ; les arguments sont parsés avec `JSON.parse` natif capturé avant le code apprenant ; aucun attendu n'est présent dans ce wrapper ; le résultat est lu par l'API C de QuickJS (`typeof`/getNumber/getString, jamais de sérialisation générique du code apprenant). Le Worker vérifie explicitement que la tranche du wrapper contient **le code validé verbatim** (aucune normalisation de fins de ligne, de séparateurs Unicode ni de positions) ; le littéral d'arguments JSON échappe U+2028/U+2029. Les diagnostics d'erreur de la ligne 1 sont décalés de la longueur du préfixe de confiance ; les lignes suivantes correspondent aux lignes du code apprenant. **Conséquence documentée :** le code évalué s'exécute dans une fonction `"use strict"` (les affectations à un nom non déclaré lèvent une `ReferenceError`, contrairement au mode libre non strict du workspace) ; les fonctions déclarées au niveau supérieur du code apprenant restent accessibles au wrapper sur la même portée lexicale.
- limites QuickJS existantes : 8 MiB mémoire, 128 KiB pile, 1 000 ms (wrapper + clics), 300 opérations DOM, 1 000 appels hôte, 100 entrées console, 20 listeners, snapshot 12 000 caractères ; watchdog Worker 1 600 ms et watchdog hôte 5 000 ms ; nouveau Worker/contexte après erreur/timeout/Stop.

**Pourquoi la file de microtâches vide n'est pas la preuve :** le Worker draine encore les jobs en attente par prudence, mais la garantie de synchronie vient de la **grammaire fermée + profil moteur/verrouillage** : `async`/`await`/générateurs/`Promise` ne peuvent pas être validés, `Promise`/`Proxy` n'existent pas dans le contexte d'évaluation, `eval`/`Function` sont neutralisés. Un contexte d'évaluation peut toujours contenir du code synchrone hostile (boucle infinie, allocation, mutation de prototypes) : il reste borné par les limites/watchdogs et ne peut ni accéder au réseau/stockage ni falsifier le correcteur hôte.

### 2.5 Limites explicites du contrat synchrone

- Le valideur est un analyseur de confiance écrit pour ce sous-ensemble ; il n'est pas une preuve formelle d'équivalence avec la spécification ECMAScript ni un audit de sécurité exhaustif. Toute évolution de grammaire doit être revue et testée avec des cas adverses. La revue 01 a corrigé la frontière de commentaire de ligne (CR/LS/PS), l'alignement strict de portée/contexte mono-instruction et ajouté une matrice de divergences lexer/parseur/QuickJS ; elle ne prétend pas à une preuve formelle de sécurité.
- Les accès calculés dynamiques (`obj[expr]`) restent autorisés pour les tableaux/objets ; le verrouillage runtime retire `eval`/`Function`/`Promise` et le correcteur n'utilise jamais les prototypes modifiés par le code apprenant. Un accès dynamique ne peut donc pas compiler de code ni créer de promesse.
- `new`, `class`, `async`, `await`, `Promise`, littéraux regex/template, flèches et déstructuration sont hors sous-ensemble évalué : ils produisent un état explicite **non évalué**, jamais une réussite. Le contrat n'étend pas la façade Promise et n'ajoute aucun parseur tiers.

## 3. LOT C — Trois exercices pilotes expérimentaux (hors curriculum)

Référentiel : `atlas-js-evaluation-pilot@1` dans `academy/atlas/js-evaluation.mjs`. Aucun ajout de compétence pilote à `ATLAS_SKILLS` (18, dont les 6 compétences Module 2 durables) / `ATLAS_WORK_ITEMS` (14) / référentiels d'évaluation du curriculum ; les pilotes restent hors stockage/passeport, aucun format de sauvegarde modifié.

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

### 3.4 Scénarios complémentaires générés, bornés et reproductibles (EVALUATION REVIEW 01 — JS-EVAL-002)

Les scénarios fixes ci-dessus sont **conservés en premier, inchangés** (mêmes identifiants, entrées et attendus). `getAtlasJsEvaluationPlan(pilotId, { seed })` ajoute pour chaque pilote **3 scénarios générés** (total : 8 pour `pilot-revenue`, 8 pour `pilot-cart-total`, 6 pour `pilot-dom-counter`). La graine par défaut est `ATLAS_JS_EVALUATION_DEFAULT_SEED = 20261220` (entier non signé 32 bits, affiché dans l'UI et conservé dans le résumé `seed`) ; une graine explicite invalide est rejetée. Même graine ⇒ mêmes scénarios ; graine différente ⇒ scénarios générés différents. Aucun scénario généré n'a d'attendu égal aux attendus fixes, et les 3 attendus générés sont distincts entre eux.

| Pilote | Scénarios générés | Bornes | Attendus |
|---|---|---|---|
| `pilot-revenue` | 3 (`generated-1..3`) | prix multiples de 0,25 dans `[0.25, 99]`, quantité entière dans `[1, 24]`, args JSON bornés | `price * quantity` calculé **dans le correcteur hôte** (produits binaires exacts), distinct des valeurs fixes `{50,0,7.5,10000}` et distincts entre eux |
| `pilot-cart-total` | 3 (`generated-1..3`) | tailles de panier permutées de `{4,5,6}` (max 6 articles), prix multiples de 0,25 dans `[0.25, 40]`, quantités entières `[0, 12]`, premier article décimal à quantité positive, dernier article à quantité nulle | somme `item.price * item.quantity` calculée **dans le correcteur hôte**, `> 0`, distincte des valeurs fixes `{40,0,28,5,17}` et distincte entre scénarios générés |
| `pilot-dom-counter` | 3 (`generated-1..3`) | 3 longueurs de séquence distinctes tirées de `{2,4,5,6,7,8}` (≤ limite protocole 12), séquence de cibles `add-item` uniquement, DOM démo borné | `qty = String(n)` et `cart-total = "Total: " + (n * 40) + " €"` calculés côté hôte dans `expectedDom`, distincts des cas fixes 0/1/3 clics |

La graine et les entrées générées sont **locales et publiques** : ces scénarios renforcent la couverture pédagogique (réponses constantes, tables limitées aux seuls cas fixes, tailles de paniers variables, zéros/décimales, séquences de clics variées, solutions mathématiquement équivalentes) mais **ne constituent pas un dispositif antifraude inviolable** ; une évaluation entièrement locale reste contournable par une table codant toutes les entrées connues, et aucun crédit durable n'est produit. Les solutions légitimes mathématiquement équivalentes (`quantity * price`, boucle d'addition par `price`, boucle indexée `quantity * price`, variantes DOM équivalentes) passent les scénarios fixes et générés, car les valeurs générées sont exactes en binaire (multiples de 0,25 × entiers) et comparées par nombre fini strictement égal.

## 4. LOT D — Intégrité de l'évaluation

| Exigence | Garantie mise en œuvre | Test/permission |
|---|---|---|
| Chaque scénario utilise un contexte propre | Chaque commande `evaluate` appelle `disposeActiveSession()`, crée un nouveau runtime QuickJS, un nouveau contexte (profil évaluation), un nouveau DOM virtuel et un nouveau jeu de listeners, puis détruit tout en fin de scénario ; aucun scénario ne crée de session libre `activeSession` réutilisable. | Test navigateur de pollution `Object.prototype.leakMarker` + `Number.prototype.valueOf` : 8/8 (5 fixes + 3 générés) passent uniquement si chaque scénario repart d'un contexte neuf ; tests Node/browser. |
| Entrées variées / résultats attendus | 5 scénarios fixes + 3 générés par pilote 1/2 (zéros, vide, décimal, grand, paniers 4–6 articles, valeurs générées distinctes des fixes) ; 3 fixes + 3 générés pour pilote 3 (0, 1, 3 clics + séquences 2–8 clics). Attendus générés calculés exclusivement dans le correcteur hôte, reproductibles par graine. | `js-evaluation.test.mjs` (bornes, graine, non-collision avec les fixes, rejet des graines invalides, tables fixes insuffisantes) ; tests navigateur 3 moteurs. |
| Valeur codée en dur insuffisante | Une constante unique (`return 50`, `return 40`, `return 0`) ou une table limitée aux seuls cas fixes ne passe que les scénarios fixes coïncidant ; les scénarios générés échouent, résultat global `failed`. | Tests navigateur hardcodé/partiel/table-fixe pilotes 1/2/3 + tests Node. **Limite documentée :** une table codant toutes les entrées fixes et générées par défaut reste possible dans une évaluation entièrement locale ; ce n'est pas une certification antifraude infalsifiable, et aucun crédit durable n'est attribué. |
| Message console imitant une réussite | La console est collectée comme diagnostic borné ; le correcteur note uniquement `observation`/`domReadings` revalidés. `console.log('PASS')` n'influence jamais la comparaison. | Test navigateur `fake_console` + test Node `fakeConsole`. |
| Exception / interruption / erreur ne valide rien | Exception apprenante (`status:error`) → test `failed` avec explication ; timeout/Stop/limite/erreur Runner/protocole → `not-evaluated` ; jamais `passed`. | Tests Node + navigateur (throw, timeout, Stop). |
| Modification des prototypes ne falsifie pas le correcteur | Les observations sont lues via l'API C QuickJS (type/valeur brute) ou le DOM virtuel hôte ; le wrapper capture `JSON.parse` avant le code apprenant ; les attendus/notations sont dans le module hôte hors QuickJS ; le snapshot/lectures DOM sont ré-assainis/recoupés côté hôte. | Tests Node/navigateur : mutation `Number.prototype.valueOf` retournant 50 avec retour 0 → échec 0 observé ; `Object.prototype` pollution avec marqueur inter-scénarios ; computed `constructor` neutralisé. |
| Données du correcteur non modifiables depuis l'apprenant | Les attendus ne quittent jamais l'hôte ; le Worker ne reçoit que code/entrée/args/cibles/doc ; l'iframe Runner est sur une origine distincte et le code apprenant n'a ni réseau, ni stockage, ni accès parent, ni DOM réel, ni `eval`/`Function`/`Promise`. | Tests existants d'isolation + tests `js-evaluation` ; contraintes CSP inchangées. |
| Types et valeurs bornés | Protocole strict : args JSON bornés (16 args, profondeur 6, 512 nœuds, chaînes 1 000), entrée allowlistée, clics ≤12, observations ≤8, observation typée bornée (string 1 000, marqueurs 64), lectures DOM ≤2 000, console/snapshot/erreurs/timings bornés ; client et Runner revalident les formes exactes. | Tests Node protocole/client + tests navigateur. |
| Cohérence du résumé d'évaluation (JS-EVAL-003) | `summarizeAtlasJsEvaluation` exige **exactement un résultat valide par scénario attendu** (fixes + générés via `expectedScenarios`) : identifiants inconnus, doublons, scénarios manquants, résultats supplémentaires, résultats/array malformés, champs manquants/extra, statuts invalides, statuts incompatibles avec raison/observation/explication (`passed` avec raison, `failed` avec raison non-échec, `not-evaluated` avec observation ou raison d'échec) ⇒ résumé global `not-evaluated` technique avec lignes non évaluées, jamais un faux succès. Les métadonnées appelantes ne peuvent pas écraser `status`/compteurs/contrat. | Tests unitaires Node permanents (succès exact, échecs, non évalués, chaque incohérence, plan 8 scénarios, graine). |
| Résultats obsolètes rejetés | Résolutions liées à `inputRevision` + code + pilote ; toute édition efface immédiatement résultat/aperçu et invalide ; réponse arrivant après changement de code pendant l'exécution est écartée ; changement de pilote efface le résultat ; Reset/Stop/leave nettoient le client/session. | Tests navigateur stale/edit/pilot change/change pendant exécution/Stop. |
| Constructions hors périmètre non évaluées | Validateur AST avant tout runtime : `status:"out_of_scope"`, `validation.code` (`out-of-scope`, `syntax-error`, `code-too-large`), tous les tests affichés `not-evaluated` ; aucun code rejeté n'est exécuté. | Tests Node (liste étendue) + navigateur (async, Promise, eval, Function, constructor, globalThis, syntax error). |
| Pas de certification infalsifiable revendiquée | Copie et UI rappellent « local experimental pilot only, no skill credit, no passport entry, no saved code » ; aucun badge de maîtrise, aucun crédit, aucune sauvegarde/passeport. | Tests navigateur d'absence de changement IndexedDB/stockages/passeport + test Node comptages curriculum. |

## 5. LOT E — Interface expérimentale `Run tests`

- **Commande distincte** : bouton `#atlasJsRunTests` (`data-action="atlas-js-run-tests"`, libellé `Run tests`) distinct de `#atlasJsRun` (`Run`). `Run` reste l'exécution libre `atlas-js-execution-contract@1` ; `Run tests` évalue le code courant contre le pilote sélectionné sous `atlas-js-evaluation@1`.
- **Sélecteur de pilote** : `#atlasJsPilot` (3 options), énoncé `#atlasJsPilotPrompt`, bouton `#atlasJsLoadStarter` pour charger le code de départ dans l'éditeur (mémoire uniquement, non exécuté, non sauvegardé).
- **Panneau « Evaluation tests »** : affiche systématiquement la version du contrat `atlas-js-evaluation@1`, du référentiel `atlas-js-evaluation-pilot@1` et la graine (`#atlasJsEvaluationVersion`, `seed <code>…</code> reproductible), la mention « Pilot only · no credit », le statut global (`#atlasJsEvaluationOverall` `data-evaluation-status` = `passed`/`failed`/`not-evaluated`, `data-evaluation-seed`), le nombre de tests (`fixes + générés`), l'explication, puis une liste `#atlasJsEvaluationTests` : un élément par test avec `data-test-status`, `data-scenario-kind` (`fixed`/`generated`), libellé `Passed`/`Failed`/`Not evaluated`, **attendu** (`Expected: …`), **obtenu** (`Obtained: …`), explication compréhensible et détail technique borné le cas échéant. Les constructions hors périmètre affichent explicitement `Not evaluated — outside the supported synchronous subset: …` (ou `syntax error`).
- **Aperçu** : pour le pilote DOM, l'aperçu sandboxé existant (`iframe sandbox=""`, CSP `script-src 'none'`) affiche le snapshot sanitisé du dernier scénario DOM exécuté et son statut (`pilot evaluation scenario "<id>"`), sans script apprenant ; l'utilisateur ne peut pas cliquer pour déclencher le code dans l'aperçu (les clics sont contrôlés par l'hôte).
- **Aucun badge de maîtrise, aucun crédit durable, aucune modification du passeport** : pas de nouvelle compétence, pas d'écriture IndexedDB/backup/passeport, pas de sauvegarde du code, du pilote ou des résultats ; les résultats sont en mémoire de l'onglet et effacés à l'édition/au changement de pilote/au Reset.

## 6. Validation et références

Les tests permanents sont : `academy/atlas/js-evaluation.test.mjs` (valideur AST avec fins de ligne LF/CRLF/CR/U+2028/U+2029, portée stricte, NUL/chaînes/HTML/commentaires, protocole, client, correcteur hôte, scénarios générés bornés/reproductibles par graine, résumé d'intégrité strict, comptages curriculum) et les tests navigateur `test_evaluation_*` de `academy/tests/browser/test_atlas_js.py` (Chromium/Firefox/WebKit Playwright, y compris le parcours réel de parité des fins de ligne dans les commentaires et les conventions de code synchrone). Les résultats complets, logs, matrice de divergences et limites de validation figurent dans `ATLAS-JS-EVALUATION-REVIEW-01-REPORT.md` (revue 01) et `ATLAS-JS-EVALUATION-01-REPORT.md` (mission initiale).

## 7. Module 2 — JavaScript Fundamentals (`atlas-js-curriculum@1`, expérimental local)

Le curriculum du Module 2 (six activités progressives et mini-projet `atlas.js-order-engine`, univers Harbor & Pine) réutilise le même Runner isolé, le même sous-ensemble `atlas-js-sync-subset@1` (aucune extension) et le même parcours `Run` (exécution libre) / `Run tests` (évaluation). L'édition courante est `atlas-js-module2@3`, la politique durable `atlas-js-module2-durable@3` et les référentiels courants `atlas:atlas.js-*@3` dans `academy/atlas/js-curriculum-content.mjs` ; le correcteur/générateur hôte est dans `academy/atlas/js-curriculum.mjs`. Les éditions `@2`/`@1`, politiques expérimentales et référentiels `@2`/`@1` restent gelés, non crédités et interrogeables. Les attendus restent côté hôte, les scénarios générés sont bornés/reproductibles par graine, et les résultats distinguent exécution libre, échec, réussite partielle, réussite avec assistance, réussite autonome et non évalué. Revue 01 (M2-001 à M2-005) : portes obligatoires avant attribution, solution suivie comme assistance distincte des indices et non rétroactive, starter de débogage reproduisant la `TypeError` au `Run` libre, validation du projet par 18 scénarios fixes. **PERSISTENCE 01 / JS SKILL PASSPORT 01 :** brouillons, révisions (40/activité), tentatives évaluées du vrai `Run tests`, événements d'assistance et préférence d'activité sont conservés dans la base ATLAS existante (`skilltrail.atlas` v2, section `skilltrail.atlas.javascript` v1, contrat `atlas-js-persistence@1`) et inclus dans les sauvegardes natives/globales v2 ; migration v1 → v2 additive, sauvegardes v1 historiques lisibles, données JS préservées éditeur désactivé. Seules les tentatives `@3` confirmées, portes et contrôles mappés réussis, avec révision/assistance valides, peuvent créditer les compétences JavaScript dans le passeport local (pratique locale, jamais une certification) ; `@1`/`@2` restent un historique non crédité. Les pilotes restent des outils de diagnostic distincts, non persistés. Documentation : `academy/atlas/JS-CURRICULUM.md`, `academy/atlas/JS-PERSISTENCE.md` ; rapports : `ATLAS-JS-CURRICULUM-01-REPORT.md`, `ATLAS-JS-CURRICULUM-REVIEW-01-REPORT.md`, `ATLAS-JS-PERSISTENCE-01-REPORT.md`, `ATLAS-JS-SKILL-PASSPORT-01-REPORT.md`.

## 8. Suivre les navigateurs là où QuickJS répondait autrement, sans le dire (D-174)

`BROWSER_RULES_CODE` (`runner/forms-guest.mjs`) est évalué dans le contexte isolé, avant l'amorce et avant le code de l'apprenant, dans tous les profils. Il remplace des fonctions natives de ce contexte :

- `sort`, `toSorted` : mêmes étapes que Chrome sous 64 éléments, ex æquo compris. Une fonction qui répond `true` ou `false` arrête le code avec une explication : QuickJS triait, Chrome ne change rien.
- `localeCompare` : lettres, puis accents, puis majuscules. Options `sensitivity` et `numeric` ; la langue demandée est ignorée.
- `Number.prototype.toLocaleString` : refusé avec une explication, au lieu de rendre le nombre sans mise en forme.

**Menaces.** C'est du code de confiance, mais invité : il a exactement les droits du code de l'apprenant. Il n'ajoute aucun nom global, ne reçoit pas le pont et n'appelle jamais l'hôte. S'il était détourné, le détournement resterait dans le contexte, détruit après chaque exécution. Limites de temps, de mémoire et de pile inchangées ; le protocole et les versions de messages aussi.

**Compatibilité.** Les anciens modules continuent : un tri qui répond un nombre sans ex æquo donne le même ordre. Les résultats enregistrés ne sont pas recalculés. Référence des tests : Node, qui a le moteur de Chrome (`academy/atlas/browser-rules.test.mjs`).
