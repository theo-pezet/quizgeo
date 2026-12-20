# ATLAS JS EXECUTION CONTRACT 01 — contrat d'exécution du prototype local

**Statut :** contrat expérimental local, hors artefacts déployables Academy. **Pas un moteur d'évaluation pédagogique, pas une preuve de compétence, pas une validation de sécurité.**
**Version :** `atlas-js-execution-contract@1` (2026-12-20). Ce document est la référence du contrat ; voir `ATLAS-JS-EXECUTION-CONTRACT-01-REPORT.md` (racine) pour les preuves, limites et la recette.

## 1. Décision produit et portée

Le premier curriculum JavaScript portera sur :

1. les **fonctionnalités synchrones** du langage JavaScript exécutées dans QuickJS-WASM isolé ;
2. les **événements déclenchés par l'utilisateur** via le sous-ensemble contrôlé de DOM virtuel (un clic sur une cible fixe).

**Promise, `async` et `await` ne font pas partie des compétences évaluées du premier module.** Ils restent exécutables dans le prototype à titre d'**expérimentation hors périmètre** ; un statut `ok` expérimental n'est jamais une preuve pédagogique ni une démonstration d'absence de rejet ou de comportement asynchrone.

## 2. Surface évaluable (contrat synchrone + clic)

### 2.1 Capacités synchrones supportées

- Littéraux, variables (`const`, `let`, `var`), opérateurs, conversions usuelles.
- Conditions (`if`/`else`, `switch`), boucles (`for`, `while`, `do...while`, `for...of`), `break`/`continue`.
- Fonctions (déclarations, expressions, fléchées), fermetures, portée, `return`.
- Tableaux et objets : littéraux, accès/mutation de propriétés et d'index, méthodes usuelles, `length`, `JSON` standard, `Math`, `String`/`Number`/`Boolean`/`Array`/`Object` de base fournis par QuickJS.
- Chaînes, nombres, booléens, `null`, `undefined` (console typée bornée ; `NaN`/`Infinity` sérialisés en chaînes sous type `number`).
- Exceptions **synchrones** `try`/`catch`/`finally`/`throw` ; une exception non interceptée ne produit jamais `ok` (`UncaughtValueError` pour une valeur falsy, `SyntaxError`/`ReferenceError`/`TypeError` natifs, etc.).
- `console.log(...)` borné (≤ 100 entrées, ≤ 16 args/appel, ≤ 500 caractères/arg, ≤ 12 000 caractères) ; valeurs non primitives rendues par marqueur (`[object]`, `[function]`, `[symbol]`, `[bigint]`), sans inspection de getters.
- Pas de `eval()`/`new Function()` de l'hôte ; un `eval('1+1')` invité reste confiné au contexte QuickJS (résultat `2`), sans capacité hôte supplémentaire.

### 2.2 Événements supportés

- Unique type d'événement : **`click`** contrôlé, déclenché par le bouton de confiance de l'hôte **hors aperçu** (`Trigger click on #add-button`), via `MessagePort` dédié, validé par schéma (`eventType:"click"`, `targetId` dans la fixture fixe).
- Cibles virtuelles fixes : `#app` (`main`), `#title` (`h1`), `#status` (`p`), `#add-button` (`button`), `#summary` (`p`).
- API virtuelle : `document.querySelector(selector)` (`#id`, `.class`, `tag`, `tag#id`, `tag.class`, ≤ 120 caractères), `element.textContent` (lecture/écriture ≤ 2 000 caractères par nœud), `classList.add/remove/toggle/contains` (jetons ≤ 64 caractères, ≤ 20 classes/élément), `addEventListener('click', handler)` (≤ 20 listeners), objet événement `{type, target, currentTarget, defaultPrevented, preventDefault(), stopPropagation()}` (bouchon sans propagation).
- Un seul clic synthétique par commande ; pas de bubbling/capture, pas de surcharges, pas de coordonnées, pas de formulaires, pas de timers, pas de réseau/stockage.
- Un événement accepté est traité dans la session active ; une erreur d'événement dispose la session ; le Run suivant repart dans un runtime/contexte et un DOM virtuels neufs. Un événement dupliqué est rejeté (`duplicate-event-id`) sans seconde mutation ; un résultat d'événement n'est jamais un crédit pédagogique.

### 2.3 Ce qui est hors surface évaluable

- `Promise`, `async`/`await`, microtâches, callbacks asynchrones, `setTimeout`/`setInterval`, I/O, réseau, stockage, workers, navigation, APIs navigateur, accès au DOM réel/`innerHTML`/CSSOM, `querySelectorAll`, etc.
- Toute manipulation du DOM réel ou des marqueurs de l'hôte est impossible depuis QuickJS ; le DOM virtuel ne produit qu'un snapshot sérialisé/échappé, revérifié par l'hôte et rendu dans une iframe `sandbox=""` avec CSP `script-src 'none'`.
- Les **diagnostics** (`status`, `console`, `error`, `elements`, timings) sont des observations techniques bornées, **jamais des preuves pédagogiques** : aucun calcul de maîtrise/crédit/passeport n'existe dans ce prototype, et aucun champ `passed`/`credit` n'est produit ni accepté.

## 3. Suivi asynchrone actuel : limites exactes

Le prototype conserve une façade `Promise` invitée pour les expérimentations, sans hook moteur natif (le binding `quickjs-emscripten@0.32.0` épinglé n'expose pas de tracker de rejets de promesses). Elle suit :

- `new Promise(executor)`, `Promise.resolve`, `Promise.reject`, `Promise.all`, `Promise.race`, `Promise.allSettled`, `Promise.any`, `Promise.withResolvers` ;
- `.then`, `.catch`, `.finally`, `await` sur les promesses suivies (y compris rejets interceptés) ;
- jusqu'à **4 enregistrements de rejet inspectés** (motif borné par l'extracteur de diagnostics) ; au-delà, le compteur exact des rejets en débordement est tenu avec un drapeau « handled » par promesse (mémoire constante, sans inspection du motif hors capacité) ;
- si un rejet en débordement reste non géré, le run produit une erreur **explicite** `UnhandledRejectionError` / `UnhandledRejectionLimitError` (statut `error`, message « Promise rejection tracking capacity exceeded... not inspected... cannot be reported as success ») ; si tous les rejets en débordement sont finalement gérés dans la même exécution, le run peut réussir ;
- un rejet non géré dans la capacité produit `UnhandledRejectionError` avec le motif inspecté et, s'il existe en plus des rejets en débordement, une mention `[tracking capacity exceeded: N additional unhandled rejection(s) were not inspected]`.

### 3.1 Cas dont le résultat est indéterminé / non démontré

| Cas | État du suivi | Conséquence contractuelle |
|---|---|---|
| Rejet d'une promesse créée par une fonction `async` puis **abandonnée sans `.then`, `.catch` ni `await`** (ex. `(async function(){ throw 0; })();`) | **Non suivi** par la façade (pas de hook de création de promesse interne) | **Indéterminé** : un résultat expérimental `ok` ne démontre pas l'absence de rejet. Jamais évaluable au titre du contrat 01. |
| Promesse native/étrangère ou thenable créé hors façade (constructeur copié avant bootstrap, autre implémentation, etc.) | Non suivi | Indéterminé / hors contrat. |
| Rejets au-delà de la capacité de 4 enregistrements | Comptés exactement + état explicite ; motif non inspecté | **Non-succès explicite** tant qu'au moins un rejet en débordement reste non géré ; si tous sont gérés, pas de rejet restant. |
| Activité asynchrone interne non routée par la façade (mécanismes internes QuickJS, jobs natifs) | Non observable par la façade | Indéterminé ; ne peut pas fonder une évaluation asynchrone. |
| Timeout, mémoire, pile, sortie, microtâches, DOM, `Stop`, erreur Runner | Statuts fermés et non-`ok` | **Jamais une réussite** ; récupération par runtime/Worker neuf. |

**Règle explicite :** tant que le mécanisme de suivi n'est pas exhaustif au niveau moteur, on ne prétend pas avoir démontré l'absence de rejet non géré pour du code asynchrone arbitraire. La façade `Promise` ne doit pas être étendue indéfiniment pour simuler un hook moteur inexistant.

## 4. Distinguer fonctionnalités évaluables et expérimentations hors périmètre

### 4.1 Approches rejetées pour le contrat 01

- **Expression régulière ou analyse textuelle simple** : rejetée comme frontière de sécurité ou preuve d'absence d'asynchrone (contournable par syntaxe/Unicode/`eval`, chaînes, alias, etc.). Aucune regex de ce type n'est utilisée dans le code.
- **Étendre indéfiniment la façade `Promise`** : rejeté ; la façade reste bornée à son périmètre documenté et ne prétend pas remplacer un hook moteur.
- **Nouvelle dépendance de parsing ou QuickJS modifié** : non introduite dans cette mission sans décision technique dédiée.

### 4.2 Étude d'une séparation fiable (pour décision ultérieure)

Pour rendre le contrat **exécutoire** (et pas seulement documentaire), une des options suivantes devra être décidée et testée :

1. **Profil moteur « évaluation synchrone »** : contexte QuickJS où `Promise`/`async`/`await` sont désactivés ou rejetés de façon déterministe avant/sans exécuter de code apprenant, avec échec contrôlé et récupération propre. Une sonde locale avec `DefaultIntrinsics.Promise=false` montre que `Promise` devient `ReferenceError` mais qu'une fonction `async` peut encore provoquer un abort WASM à la destruction du runtime : cette voie **n'est pas acceptable en l'état** et exigerait un hook/option QuickJS ou un build modifié validé (hors périmètre 01).
2. **Validateur de paquet/bytecode avant évaluation** : un parseur/validateur de confiance (nouvelle dépendance ou API de compilation QuickJS `JS_EVAL_FLAG_COMPILE_ONLY`) rejetant explicitement `async`/`await`/`Promise`/microtâches et n'acceptant que la grammaire synchrone + surface DOM/console allowlistée, avec tests d'évasion ; toute nouvelle dépendance exige une décision technique et une revue de chaîne d'approvisionnement.
3. **Hook moteur de rejets de promesses** (tracker QuickJS/WASM exporté) pour rendre le suivi asynchrone exhaustif, y compris fonctions `async` et promesses internes, avec tests de débordement et de gestion tardive ; condition préalable à toute évaluation asynchrone.
4. **En attendant** : le contrat 01 s'applique par **construction des activités** (premier module : uniquement des tâches synchrones + clics, sans Promise/async dans le scénario évalué) et le prototype reste un **diagnostic expérimental**. L'interface affiche le rappel de contrat ; aucun résultat expérimental n'est utilisé comme preuve pédagogique.

### 4.3 Conditions nécessaires pour autoriser une évaluation asynchrone

- Mécanisme de suivi exhaustif des rejets non gérés (hook moteur ou runtime instrumenté couvrant toutes les créations de promesses, y compris `async`, `await`, thenables et files de microtâches), ou profil synchrone vérifié qui rejette déterministiquement toute construction asynchrone.
- Sémantique d'ordonnancement et d'épuisement des microtâches spécifiée, bornée et testée sur Chromium/Firefox/WebKit Playwright (et Safari physique avant une promesse Safari) ; pas d'abort WASM sur code hostile.
- Gestion bornée des rejets (capacité, débordement explicite, gestion tardive, rejets multiples) sans réussite trompeuse ; tests permanents avant/après.
- Versionnement du contrat (`atlas-js-execution-contract@2+`), revue de sécurité/architecture indépendante, décision technique explicite sur la dépendance/le moteur, et absence d'activation publique automatique.

## 5. Frontières de confiance associées

- **Diagnostics ≠ preuves pédagogiques** : jamais de score/crédit ; `status !== "ok"` ou incertitude d'overflow ⇒ non-succès ; timeout/erreur/Stop ⇒ non-succès.
- **Sondes Proxy/prototype** : bornées à 3 lectures `getOwnPropertyDescriptor` de clés fixes (`name`/`message`/`stack`), plus une vérification d'identité de prototype native pour le nom d'erreur, sous budget d'inspection de 50 ms ; un trap Proxy peut exécuter du code apprenant avec des effets de bord invités bornés (console/DOM) : les diagnostics ne sont **pas** présentés comme exempts d'effets de bord pour des Proxy adverses, et aucun code hôte n'est exécuté par le trap. Les getters, `toJSON`, `toString`, `valueOf`, cycles et propriétés héritées ne sont pas invoqués/lus.
- **DOM virtuel** : les interactions modifient uniquement le modèle virtuel en mémoire du Worker ; jamais les marqueurs, stockages ou données de l'hôte (vérifié avant/après attaques sur marqueurs synthétiques). L'aperçu est un snapshot assaini dans `sandbox=""` + CSP `script-src 'none'`.
- **Ressources** : limites QuickJS (8 MiB mémoire, 128 KiB pile, 1 s), limites DOM/console/microtâches/historiques, watchdog externe Worker 1 600 ms, terminaison/redémarrage, récupération testée sur 3 moteurs. Aucun plafond OS absolu de la mémoire du Worker n'est revendiqué.

Voir `ATLAS-JS-EXECUTION-CONTRACT-01-REPORT.md` pour les preuves avant/après JS-005, la matrice de validation et la recette locale.
