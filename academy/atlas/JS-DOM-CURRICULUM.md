# ATLAS — Module 3 : JavaScript DOM & Events (aperçu expérimental `atlas-js-module3@2` — revue 01)

**Statut :** aperçu expérimental local, accessible uniquement dans l'espace JavaScript existant (`?atlas=1&atlas-js=1`, Runner local sur origine distincte, sans activation publique). **Contrats :** `atlas-js-dom-curriculum@1` pour le curriculum/correcteur Module 3, politique `atlas-js-module3-experimental@2`, édition `atlas-js-module3@2`, sept référentiels courants `atlas:atlas.js-dom-*@2`. Les sept référentiels de l'édition précédente `atlas-js-module3@1` / `atlas-js-module3-experimental@1` (`atlas:atlas.js-dom-*@1`) restent exposés, gelés et traçables dans `ATLAS_JS_DOM_REFERENTIALS` (14 entrées). Le transport réutilise inchangé `atlas-js-evaluation@1` (`evaluate`), le sous-ensemble `atlas-js-sync-subset@1`, le protocole `atlas-js-protocol@1`, le virtual DOM, le Runner QuickJS-WASM, le watchdog et la CSP/sandbox existants.

**Périmètre volontairement limité :** aucun crédit durable Module 3, aucune nouvelle persistance Module 3, aucun changement des formats de sauvegarde, aucun changement des preuves/référentiels/code Module 2, aucune nouvelle dépendance, aucun changement Runner/protocole/CSP/sandbox/packaging/workflow/mobile/Cloudflare/QA7/Personal Alpha. Le code Module 3 et l'assistance restent en mémoire d'onglet et disparaissent au rechargement.

** Revue 01 (2026-12-23) :** DOM-001 isole les transitions d'onglet Module 2 ↔ Module 3/pilote (aucun code expérimental ne devient brouillon, révision `manual`/`start`/`restore`/`check` ni sauvegarde Module 2 ; le brouillon, les révisions et les preuves Module 2 sont restaurés/préservés, y compris en re-sélectionnant le premier item Module 2 déjà sélectionné avant Module 3) ; DOM-002 fait varier les fixtures reproductibles (nom produit, état de stock, classes/notes) et vérifie la préservation des éléments/classes non concernés tout en gardant le prix explicite `Unit price: 40 €` constant, afin qu'une solution codée en dur sur les valeurs par défaut échoue ; DOM-003 valide le plan canonique complet (item/version/seed/scénarios/`checkId`) et refuse tout plan vide, tronqué, dupliqué ou incohérent (`not-evaluated`) ; LOT D ajoute les contrôles hôtes manuels Remove/Reset du mini-projet en exécution libre uniquement.

## 1. LOT A — matrice des capacités DOM existantes

Source de vérité : `prototypes/atlas-js-isolation-poc/runner/{virtual-dom,guest-bootstrap,worker}.js`, `shared/protocol.mjs`, `shared/js-subset.mjs`, `academy/atlas/js-document.mjs`, `academy/atlas/js-evaluation.mjs`.

| Opération | Supportée aujourd'hui | Limites / remarques |
|---|---|---|
| `document.querySelector(selector)` | `#id`, `.class`, `tag`, `tag#id`, `tag.class` | Premier élément attaché en ordre document ; `null` si absent ; sélecteur ≤ 120 caractères ; balises insensibles à la casse, ids/classes sensibles à la casse ; aucun combinateur, attribut, pseudo-classe ni liste. |
| `element.textContent` (lecture/écriture) | Oui | Écriture ≤ 2 000 caractères, convertie en chaîne côté invité ; remplacer `textContent` détache les descendants du document attaché. |
| `element.classList.add/remove/toggle/contains` | Oui | Jetons valides (lettres/chiffres/`_`/`-`, ≤ 64 caractères) ; ≤ 8 classes par élément dans un document (20 dans la fixture historique) ; `toggle(token, force)` accepté. |
| `element.addEventListener('click', handler)` | Oui | ≤ 20 listeners ; gestion directe sur l'élément ciblé, sans bubbling/capture ; `removeEventListener` non supporté. |
| Événement `click` contrôlé | Oui, uniquement déclenché par l'hôte | `evaluate` accepte `clicks: string[]` (≤ 12 cibles, ids HTML de la fixture) exécutées séquentiellement dans la même session après le script ; chaque scénario `Run tests` démarre un contexte et un virtual DOM neufs. Le bouton d'édition envoie un clic sur `#add-item`. Dans le mini-projet, les contrôles hôtes manuels Remove/Reset de l'exécution libre (LOT D revue 01) envoient `#remove-item`/`#reset-cart` via la même commande `event` existante, sans nouvelle API ni script dans l'aperçu. |
| Observation DOM | `evaluate` renvoie `domReadings` (≤ 8 `observeIds`, texte) + `snapshotHtml` assaini | Le correcteur hôte recroise les lectures avec le snapshot sanitisé et vérifie aussi les classes attendues sur ce snapshot ; snapshot ≤ 12 000 caractères. |
| Objet événement | `{type,target,currentTarget,defaultPrevented,preventDefault(),stopPropagation()}` | `stopPropagation` est un bouchon sans propagation ; pas de coordonnées, `preventDefault` sans formulaire/navigation. |
| Fixture documentaire | HTML ATLAS assaini → modèle JSON borné | ≤ 300 nœuds, ≤ 120 éléments, profondeur ≤ 24, ≤ 12 000 caractères de texte, ≤ 12 attributs, noms de classes ≤ 64, ids HTML `[A-Za-z][A-Za-z0-9_-]{0,63}` ; premier id attaché gagnant. |
| Aperçu | Snapshot sérialisé/échappé dans `<iframe sandbox="">` + CSP `script-src 'none'` | Aucun script apprenant dans le DOM réel de l'Academy ni dans l'aperçu ; cliquer dans l'aperçu est sans effet. |

### Opérations non supportées (différées, aucune extension implicite)

- `document.querySelectorAll`, `getElementById`, `createElement`, `document.addEventListener`, `document.write`.
- `innerHTML`, `outerHTML`, `style`/CSSOM, `setAttribute`/`getAttribute`/`removeAttribute`, `appendChild`, `remove`, `removeChild`, insertion/reattachement, collections vivantes, propriétés `children`/`parentNode`.
- Bubbling/capture, délégation d'événements, `event.target` avancé, coordonnées, `input`/`change`/`keydown`/`submit`/`focus`, formulaires, validation native, navigation, chargement de ressources.
- Timers, promesses/microtâches évaluées (désactivées dans le contexte d'évaluation), `async`/`await`, réseau, stockage navigateur, API hôte, accès au DOM réel, layout/CSSOM.
- Toute extension significative de cette surface ou du protocole (par exemple `querySelectorAll`, création/insertion de nœuds, événements autres que `click`, propagation) **n'est pas introduite par cette mission** et devra être soumise à la direction technique avant usage pédagogique.

## 2. LOT B — six activités progressives

Univers fictif Harbor & Pine, page atelier interactive avec `#shop-title`, `#product-name`, `.price`, `#stock-status`, `#add-item`, `#remove-item`, `#reset-cart`, `#cart`, `#cart-status`, `#cart-quantity`, `#cart-total`, `#cart-note`.

| # | ID | Titre (UI anglaise) | Compétence expérimentale | Référentiel | Scénarios | Focus |
|---:|---|---|---|---|---|---|
| 1 | `atlas.js-dom-selecting` | Selecting page elements | `web.js-dom-select.apply` | `atlas:atlas.js-dom-selecting@2` | 3 fixes + 3 générés | `document.querySelector` par id, classe, balise ; premier `h2` ; `textContent`. |
| 2 | `atlas.js-dom-updating` | Updating page content | `web.js-dom-text.apply` | `atlas:atlas.js-dom-updating@2` | 3 fixes + 3 générés | Lire/composer `textContent` (nom produit et état de stock lus dans la fixture, prix explicite `Unit price: 40 €` constant), préserver les éléments/classes non concernés. |
| 3 | `atlas.js-dom-classes` | Changing visual states | `web.js-dom-classes.apply` | `atlas:atlas.js-dom-classes@2` | 3 fixes + 3 générés | `classList.add/remove/toggle` sur produit, stock et note ; préserver les autres classes/textes de la fixture. |
| 4 | `atlas.js-dom-events` | Handling click events | `web.js-dom-events.apply` | `atlas:atlas.js-dom-events@2` | 5 fixes + 3 générés | Écouteur `click` sur `#add-item`, texte + classes ; cibles non concernées sans effet. |
| 5 | `atlas.js-dom-state` | Managing interactive state | `web.js-dom-state.apply` | `atlas:atlas.js-dom-state@2` | 6 fixes + 3 générés | État `quantity` entre clics Add/Remove, plancher 0, total, statut, note, classes. |
| 6 | `atlas.js-dom-debugging` | Debugging DOM interactions | `web.js-dom-debugging.apply` | `atlas:atlas.js-dom-debugging@2` | 9 fixes + 3 générés | Starter défectueux (pluriel, retrait négatif, reset à 1, classes obsolètes) à diagnostiquer/corriger. |

Chaque activité fournit : objectifs, prérequis, explication, exemple guidé (code + sortie console attendue en Run libre + note), brief/tâches, code de départ, trois indices progressifs, solution expliquée, tests pédagogiques décrits, compétence et référentiel versionnés. Tous les codes officiels et starters restent dans `atlas-js-sync-subset@1`. Les sept entrées `@1` sont conservées gelées pour la traçabilité de l'édition précédente ; l'édition `@2` et ses référentiels `@2` sont les seuls courants.

## 3. LOT C — mini-projet interactif Harbor & Pine

`atlas.js-dom-interactive-cart` (`atlas:atlas.js-dom-interactive-cart@2`, 10 fixes + 5 générés, compétences select/text/classes/events/state) :

- `#add-item` ajoute 1 ; `#remove-item` retire 1 seulement si `quantity > 0` ; `#reset-cart` remet `quantity = 0` ; chaque gestionnaire appelle `renderCart()`.
- `#cart-quantity` : `Quantity: N` ; `#cart-total` : `Total: N*40 €`.
- `#cart-status` : `Cart is empty.` / `1 item in cart.` / `N items in cart.`.
- `#cart-note` : `Add an item to start.` / `Add one more item for a discount.` / `Quantity discount available.`.
- Classes : `#cart` `empty` (0) ou `filled` (>0) + `discount` (≥2) ; `#cart-status` `muted` (0) / `highlight` (>0) ; `#cart-note` `muted` (0) / `discount` (≥2). Ensemble canonique comparé sans dépendre de l'ordre des jetons.
- Aucun paiement, API distante, donnée personnelle, stockage navigateur, timer ni asynchrone.
- **LOT D revue 01 — interactions manuelles hôtes :** après un `Run` libre réussi du mini-projet, `#atlasJsClickRemove` et `#atlasJsClickReset` (panneau Module 3) envoient respectivement un clic sur `#remove-item` et `#reset-cart` via la commande `event` existante du Runner ; `#atlasJsClickButton` reste le déclencheur Add. Ces contrôles ne produisent jamais de résultat pédagogique, ne sont ni enregistrés ni crédités, restent désactivés sans session libre active ou hors mini-projet, et l'aperçu demeure sans script (`sandbox=""`, CSP `script-src 'none'`).

Scénarios limites fixes : panier vide, retrait sur panier vide, retraits répétés sous zéro, ajout/retrait, reset après trois ajouts, nouvelle interaction après reset, quatre ajouts (160 €), apparition puis disparition de la remise. Cinq scénarios générés par graine (`ATLAS_JS_DOM_DEFAULT_SEED = 20261220`) produisent des séquences de clics reproductibles (avec retraits, resets et interactions ultérieures), chacune dans un contexte neuf.

## 4. LOT D — correcteur pédagogique hôte

`academy/atlas/js-dom-curriculum.mjs` calcule seul les attendus (textes + classes) à partir de la spécification, des données initiales de la fixture et des clics ; chaque scénario porte son document de fixture reproductible (`scenario.document`, `fixtureData`, `fixtureLabel`) et le Worker ne reçoit que `code`, `entry: null`, `args: []`, `clicks`, `observeIds`, `document`. Pour chaque scénario :

1. valide la réponse et la porte `sync-subset` (hors sous-ensemble, syntaxe, taille → `not-evaluated`) ;
2. distingue les constructions hors périmètre DOM (`UnsupportedApiError`, `UnsupportedSelectorError`, `UnsupportedEventError`, API navigateur indisponible → `not-evaluated` / `out-of-scope`) des erreurs pédagogiques d'exécution (`TypeError` d'un sélecteur erroné → `failed` / `runtime-error`) ;
3. traite timeout, Stop, mémoire/pile, limite DOM, erreur Runner/protocole et watchdog comme `not-evaluated`, jamais comme réussite ou échec pédagogique ;
4. exige un snapshot sanitisé et recroise chaque `domReadings` avec le snapshot (protocole rejeté si divergence) ;
5. compare les textes observés et les classes canoniques extraites du snapshot sanitisé aux attendus hôte ;
6. agrège les contrôles et compétences avec portes `sync-subset`/`observations-valid` obligatoires, résultats en échec visibles et attribution partielle limitée aux contrôles mappés réussis ;
7. refuse les ensembles de résultats incomplets, dupliqués, inconnus, malformés ou incohérents (`integrity.ok=false`, `not-evaluated`, aucune compétence) ;
8. **DOM-003 (revue 01)** : `summarizeAtlasJsDomEvaluation` dérive le plan canonique de l'item courant et de la graine, valide version/édition/politique/`evaluationRef`/module et refuse tout plan fourni vide, tronqué, avec scénario manquant/extra/dupliqué, `checkId` erroné, libellé/`generated` incohérent ou graine différente ; une exécution incomplète ne passe jamais.

**DOM-002 (revue 01) :** les fixtures sont rendues depuis des données initiales reproductibles ; Updating fait varier le nom du produit et l'état de stock (états par défaut et variantes fixes + générées), calcule les attendus à partir de ces données et conserve `Unit price: 40 €` comme constante commerciale explicite. Une solution codant en dur `Ash lounge chair` / `In stock` échoue sur les autres fixtures. Selecting et Classes génèrent des fixtures variées (textes et jetons de classes supplémentaires) et leurs observations/classes attendues étendues vérifient la préservation des éléments et classes non concernés plutôt que de compter des clics sans effet comme couverture. Les solutions équivalentes lisant les valeurs de la fixture réussissent ; les starters incomplets et les solutions constantes échouent. L'évaluation locale n'est ni infalsifiable ni antifraude.

## 5. LOT E — intégration expérimentale et limites

- Panneau `Module 3 — JavaScript DOM & Events` dans l'espace JavaScript expérimental uniquement (`#atlasJsModule3Panel`), avec sélecteur `#atlasJsDomActivity`, chargement starter, indices, solution, `Run tests` et résultats détaillés. Le panneau Module 2 et son bouton primaire restent séparés et inchangés.
- Le `Run` libre s'exécute dans le Runner isolé avec la fixture Module 3 et met à jour l'aperçu sandboxé, mais **n'est jamais une évaluation** (`free-execution`, aucun résultat pédagogique).
- L'aperçu ne contient aucun JavaScript apprenant ; il rend le snapshot sanitisé du dernier scénario évalué (ou de la fixture initiale) dans `sandbox=""` avec CSP `script-src 'none'`. Les interactions sont contrôlées par l'hôte ; cliquer dans l'aperçu ne déclenche rien.
- **Aucune persistance Module 3** : pas d'écriture IndexedDB/localStorage/sessionStorage pour les brouillons, tentatives, révisions ou assistance Module 3 ; formats et sauvegardes inchangés ; aucune donnée Module 3 dans les exports. L'assistance (indices/solution) est en mémoire d'onglet, non rétroactive, et disparaît au rechargement.
- **Aucun crédit durable** : les six compétences Module 3 restent dans `ATLAS_JS_DOM_SKILLS` et les sept référentiels courants `atlas:atlas.js-dom-*@2` (`durableCredit:false`, `persisted:false`), avec les sept `@1` gelés pour traçabilité (14 entrées) ; elles n'entrent ni dans `ATLAS_SKILLS` (toujours 18), ni dans `ATLAS_EVALUATION_REFERENTIALS`, ni dans `ATLAS_JS_CURRICULUM_REFERENTIALS` (toujours 21), ni dans le passeport. Le Module 2 conserve son crédit durable `@3` inchangé.
- **DOM-001 (revue 01)** : les changements d'onglet/activité/pilote ne transfèrent jamais de bytes Module 3/pilote vers un brouillon, une révision ou une tentative Module 2 ; `loadActivityStarter`, `restoreRevision`, `runCurriculumTests` et les transitions de portée restaurent ou préservent uniquement le brouillon/les révisions Module 2, et la re-sélection du premier item Module 2 fonctionne même déjà sélectionné avant Module 3. Preuves sur IndexedDB réel et sauvegarde native exportée.
- `curriculum/atlas.json` n'est pas modifié par cette mission : `javascript-dom` reste `practice-planned` jusqu'à l'acceptation du curriculum et la mission ultérieure de persistance/passeport Module 3.

## 6. Preuves et limites

- Node : `academy/atlas/js-dom-curriculum.test.mjs` (contenu, référentiels expérimentaux `@2`/`@1` gelés, fixtures variées, plans/protocole, correction hôte, statuts, intégrité/canonicalité DOM-003, assistance, absence de crédit/persistance).
- Navigateur ciblé Chromium/Firefox/WebKit : `test_atlas_js.py::test_dom_module3_*` (solutions officielles, alternatives, starters, constante, hors-périmètre DOM, erreur d'exécution, timeout, Stop, états obsolètes, assistance, absence d'écriture IndexedDB/localStorage, rechargement, concordance aperçu/observations) et `test_dom_review01_*` (DOM-001 portée + sauvegarde native réelle, DOM-002 fixtures/codage en dur/préservation, DOM-003 plan vide/tronqué en navigateur, LOT D contrôles manuels Remove/Reset en exécution libre sans persistance).
- Limites : WebKit Playwright n'est pas Safari physique ; lecteurs d'écran et revue pédagogique humaine non testés ; évaluation locale non antifraude ; pas de persistance ni de crédit Module 3 ; aucune extension du sous-ensemble DOM/protocole.
