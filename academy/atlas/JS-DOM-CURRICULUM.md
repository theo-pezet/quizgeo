# ATLAS — Module 3 : JavaScript DOM & Events (aperçu expérimental `atlas-js-module3@1`)

**Statut :** aperçu expérimental local, accessible uniquement dans l'espace JavaScript existant (`?atlas=1&atlas-js=1`, Runner local sur origine distincte, sans activation publique). **Contrats :** `atlas-js-dom-curriculum@1` pour le curriculum/correcteur Module 3, politique `atlas-js-module3-experimental@1`, édition `atlas-js-module3@1`, référentiels `atlas:atlas.js-dom-*@1`. Le transport réutilise inchangé `atlas-js-evaluation@1` (`evaluate`), le sous-ensemble `atlas-js-sync-subset@1`, le protocole `atlas-js-protocol@1`, le virtual DOM, le Runner QuickJS-WASM, le watchdog et la CSP/sandbox existants.

**Périmètre volontairement limité :** aucun crédit durable Module 3, aucune nouvelle persistance Module 3, aucun changement des formats de sauvegarde, aucun changement des preuves/référentiels/code Module 2, aucune nouvelle dépendance, aucun changement Runner/protocole/CSP/sandbox/packaging/workflow/mobile/Cloudflare/QA7/Personal Alpha. Le code Module 3 et l'assistance restent en mémoire d'onglet et disparaissent au rechargement.

## 1. LOT A — matrice des capacités DOM existantes

Source de vérité : `prototypes/atlas-js-isolation-poc/runner/{virtual-dom,guest-bootstrap,worker}.js`, `shared/protocol.mjs`, `shared/js-subset.mjs`, `academy/atlas/js-document.mjs`, `academy/atlas/js-evaluation.mjs`.

| Opération | Supportée aujourd'hui | Limites / remarques |
|---|---|---|
| `document.querySelector(selector)` | `#id`, `.class`, `tag`, `tag#id`, `tag.class` | Premier élément attaché en ordre document ; `null` si absent ; sélecteur ≤ 120 caractères ; balises insensibles à la casse, ids/classes sensibles à la casse ; aucun combinateur, attribut, pseudo-classe ni liste. |
| `element.textContent` (lecture/écriture) | Oui | Écriture ≤ 2 000 caractères, convertie en chaîne côté invité ; remplacer `textContent` détache les descendants du document attaché. |
| `element.classList.add/remove/toggle/contains` | Oui | Jetons valides (lettres/chiffres/`_`/`-`, ≤ 64 caractères) ; ≤ 8 classes par élément dans un document (20 dans la fixture historique) ; `toggle(token, force)` accepté. |
| `element.addEventListener('click', handler)` | Oui | ≤ 20 listeners ; gestion directe sur l'élément ciblé, sans bubbling/capture ; `removeEventListener` non supporté. |
| Événement `click` contrôlé | Oui, uniquement déclenché par l'hôte | `evaluate` accepte `clicks: string[]` (≤ 12 cibles, ids HTML de la fixture) exécutées séquentiellement dans la même session après le script ; chaque scénario `Run tests` démarre un contexte et un virtual DOM neufs. Le bouton d'édition envoie un seul clic sur `#add-item`. |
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
| 1 | `atlas.js-dom-selecting` | Selecting page elements | `web.js-dom-select.apply` | `atlas:atlas.js-dom-selecting@1` | 3 fixes + 3 générés | `document.querySelector` par id, classe, balise ; premier `h2` ; `textContent`. |
| 2 | `atlas.js-dom-updating` | Updating page content | `web.js-dom-text.apply` | `atlas:atlas.js-dom-updating@1` | 3 fixes + 3 générés | Lire/composer `textContent`, libellés prix/stock/titre panier. |
| 3 | `atlas.js-dom-classes` | Changing visual states | `web.js-dom-classes.apply` | `atlas:atlas.js-dom-classes@1` | 3 fixes + 3 générés | `classList.add/remove/toggle` sur produit, stock et note. |
| 4 | `atlas.js-dom-events` | Handling click events | `web.js-dom-events.apply` | `atlas:atlas.js-dom-events@1` | 5 fixes + 3 générés | Écouteur `click` sur `#add-item`, texte + classes ; cibles non concernées sans effet. |
| 5 | `atlas.js-dom-state` | Managing interactive state | `web.js-dom-state.apply` | `atlas:atlas.js-dom-state@1` | 6 fixes + 3 générés | État `quantity` entre clics Add/Remove, plancher 0, total, statut, note, classes. |
| 6 | `atlas.js-dom-debugging` | Debugging DOM interactions | `web.js-dom-debugging.apply` | `atlas:atlas.js-dom-debugging@1` | 9 fixes + 3 générés | Starter défectueux (pluriel, retrait négatif, reset à 1, classes obsolètes) à diagnostiquer/corriger. |

Chaque activité fournit : objectifs, prérequis, explication, exemple guidé (code + sortie console attendue en Run libre + note), brief/tâches, code de départ, trois indices progressifs, solution expliquée, tests pédagogiques décrits, compétence et référentiel versionnés. Tous les codes officiels et starters restent dans `atlas-js-sync-subset@1`.

## 3. LOT C — mini-projet interactif Harbor & Pine

`atlas.js-dom-interactive-cart` (`atlas:atlas.js-dom-interactive-cart@1`, 10 fixes + 5 générés, compétences select/text/classes/events/state) :

- `#add-item` ajoute 1 ; `#remove-item` retire 1 seulement si `quantity > 0` ; `#reset-cart` remet `quantity = 0` ; chaque gestionnaire appelle `renderCart()`.
- `#cart-quantity` : `Quantity: N` ; `#cart-total` : `Total: N*40 €`.
- `#cart-status` : `Cart is empty.` / `1 item in cart.` / `N items in cart.`.
- `#cart-note` : `Add an item to start.` / `Add one more item for a discount.` / `Quantity discount available.`.
- Classes : `#cart` `empty` (0) ou `filled` (>0) + `discount` (≥2) ; `#cart-status` `muted` (0) / `highlight` (>0) ; `#cart-note` `muted` (0) / `discount` (≥2). Ensemble canonique comparé sans dépendre de l'ordre des jetons.
- Aucun paiement, API distante, donnée personnelle, stockage navigateur, timer ni asynchrone.

Scénarios limites fixes : panier vide, retrait sur panier vide, retraits répétés sous zéro, ajout/retrait, reset après trois ajouts, nouvelle interaction après reset, quatre ajouts (160 €), apparition puis disparition de la remise. Cinq scénarios générés par graine (`ATLAS_JS_DOM_DEFAULT_SEED = 20261220`) produisent des séquences de clics reproductibles (avec retraits, resets et interactions ultérieures), chacune dans un contexte neuf.

## 4. LOT D — correcteur pédagogique hôte

`academy/atlas/js-dom-curriculum.mjs` calcule seul les attendus (textes + classes) à partir de la spécification et des clics ; le Worker ne reçoit que `code`, `entry: null`, `args: []`, `clicks`, `observeIds`, `document`. Pour chaque scénario :

1. valide la réponse et la porte `sync-subset` (hors sous-ensemble, syntaxe, taille → `not-evaluated`) ;
2. distingue les constructions hors périmètre DOM (`UnsupportedApiError`, `UnsupportedSelectorError`, `UnsupportedEventError`, API navigateur indisponible → `not-evaluated` / `out-of-scope`) des erreurs pédagogiques d'exécution (`TypeError` d'un sélecteur erroné → `failed` / `runtime-error`) ;
3. traite timeout, Stop, mémoire/pile, limite DOM, erreur Runner/protocole et watchdog comme `not-evaluated`, jamais comme réussite ou échec pédagogique ;
4. exige un snapshot sanitisé et recroise chaque `domReadings` avec le snapshot (protocole rejeté si divergence) ;
5. compare les textes observés et les classes canoniques extraites du snapshot sanitisé aux attendus hôte ;
6. agrège les contrôles et compétences avec portes `sync-subset`/`observations-valid` obligatoires, résultats en échec visibles et attribution partielle limitée aux contrôles mappés réussis ;
7. refuse les ensembles de résultats incomplets, dupliqués, inconnus, malformés ou incohérents (`integrity.ok=false`, `not-evaluated`, aucune compétence).

Les solutions alternatives légitimes (sélecteurs équivalents, `toggle(token, force)`, `add`/`remove` explicites, fonctions nommées, ordre de classes différent) réussissent ; starters incomplets et solution constante échouent. L'évaluation locale n'est ni infalsifiable ni antifraude.

## 5. LOT E — intégration expérimentale et limites

- Panneau `Module 3 — JavaScript DOM & Events` dans l'espace JavaScript expérimental uniquement (`#atlasJsModule3Panel`), avec sélecteur `#atlasJsDomActivity`, chargement starter, indices, solution, `Run tests` et résultats détaillés. Le panneau Module 2 et son bouton primaire restent séparés et inchangés.
- Le `Run` libre s'exécute dans le Runner isolé avec la fixture Module 3 et met à jour l'aperçu sandboxé, mais **n'est jamais une évaluation** (`free-execution`, aucun résultat pédagogique).
- L'aperçu ne contient aucun JavaScript apprenant ; il rend le snapshot sanitisé du dernier scénario évalué (ou de la fixture initiale) dans `sandbox=""` avec CSP `script-src 'none'`. Les interactions sont contrôlées par l'hôte ; cliquer dans l'aperçu ne déclenche rien.
- **Aucune persistance Module 3** : pas d'écriture IndexedDB/localStorage/sessionStorage pour les brouillons, tentatives, révisions ou assistance Module 3 ; formats et sauvegardes inchangés ; aucune donnée Module 3 dans les exports. L'assistance (indices/solution) est en mémoire d'onglet, non rétroactive, et disparaît au rechargement.
- **Aucun crédit durable** : les six compétences Module 3 restent dans `ATLAS_JS_DOM_SKILLS` et les sept référentiels `atlas:atlas.js-dom-*@1` (`durableCredit:false`, `persisted:false`) ; elles n'entrent ni dans `ATLAS_SKILLS` (toujours 18), ni dans `ATLAS_EVALUATION_REFERENTIALS`, ni dans `ATLAS_JS_CURRICULUM_REFERENTIALS` (toujours 21), ni dans le passeport. Le Module 2 conserve son crédit durable `@3` inchangé.
- `curriculum/atlas.json` n'est pas modifié par cette première mission : `javascript-dom` reste `practice-planned` jusqu'à l'acceptation du curriculum et la mission ultérieure de persistance/passeport Module 3.

## 6. Preuves et limites

- Node : `academy/atlas/js-dom-curriculum.test.mjs` (contenu, référentiels expérimentaux, plans/protocole, correction hôte, statuts, intégrité, assistance, absence de crédit/persistance).
- Navigateur ciblé Chromium/Firefox/WebKit : `test_atlas_js.py::test_dom_module3_*` (solutions officielles, alternatives, starters, constante, hors-périmètre DOM, erreur d'exécution, timeout, Stop, états obsolètes, assistance, absence d'écriture IndexedDB/localStorage, rechargement, concordance aperçu/observations).
- Limites : WebKit Playwright n'est pas Safari physique ; lecteurs d'écran et revue pédagogique humaine non testés ; évaluation locale non antifraude ; pas de persistance ni de crédit Module 3 ; aucune extension du sous-ensemble DOM/protocole.
