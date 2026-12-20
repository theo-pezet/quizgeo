# ATLAS — Module 2 expérimental : JavaScript Fundamentals

**Statut :** curriculum expérimental local, activable uniquement avec le double opt-in loopback `?atlas=1&atlas-js=1` et une configuration Runner locale valide. **Aucun crédit durable JavaScript, aucune preuve de passeport, aucune persistance, aucun changement de format de sauvegarde, aucune activation publique.** La persistance et l'attribution durable feront l'objet d'une mission dédiée après validation du contenu.

**Contrats :** `atlas-js-curriculum@1` (évaluation Module 2), édition `atlas-js-module2@1`, politique expérimentale `atlas-js-module2-experimental@1`, moteur d'exécution `atlas-js-execution-contract@1`, sous-ensemble synchrone `atlas-js-sync-subset@1` inchangé (aucune extension nécessaire pour les solutions officielles).
**Référentiels versionnés :** `atlas:atlas.js-variables-types@1`, `atlas:atlas.js-operators-metrics@1`, `atlas:atlas.js-conditions@1`, `atlas:atlas.js-functions@1`, `atlas:atlas.js-arrays-objects@1`, `atlas:atlas.js-debugging@1`, `atlas:atlas.js-order-engine@1` (gelés, append-only pour toute évolution future).
**Sources :** contenu `academy/atlas/js-curriculum-content.mjs`, générateur/correcteur/résumé `academy/atlas/js-curriculum.mjs`, UI `academy/atlas/js-workspace.mjs`, tests `academy/atlas/js-curriculum.test.mjs` et `academy/tests/browser/test_atlas_js.py`.

## 1. Intention pédagogique et univers

Module 2 — **JavaScript Fundamentals** propose six activités progressives et un mini-projet autonome dans l'univers fictif **Harbor & Pine** (atelier de mobilier outdoor, prix en euros fictifs, aucun paiement, aucune API commerciale, aucune donnée personnelle). Les exercices enseignent le langage JavaScript (variables et types, opérateurs, conditions, fonctions, tableaux/objets/boucles, diagnostic) à travers des calculs commerciaux simples : libellé de produit, chiffre d'affaires net après remise, règle de livraison gratuite, composition de fonctions, valeur d'un catalogue, correction d'une règle de statut de commande, puis moteur de commande.

Le mini-projet **Harbor & Pine order engine** mobilise variables/types, calculs, conditions, fonctions réutilisables, tableaux/objets et validation. **Aucun DOM ni événement n'est introduit** : les activités et le mini-projet sont des fonctions synchrones pures ; l'aperçu sandboxé existant reste l'outil des pilotes de diagnostic séparés. Une extension du sous-ensemble synchrone n'est pas nécessaire ; toute extension future devra être documentée et approuvée séparément.

## 2. Tableau du curriculum

Colonnes : numéro, identifiant, titre UI anglais, compétence principale, contrat de fonction(s), scénarios fixes + générés, prérequis et focus pédagogique.

| # | ID | Titre (UI anglaise) | Compétence | Fonction(s) / contrat | Scénarios | Prérequis | Focus |
|---:|---|---|---|---|---|---|---|
| 1 | `atlas.js-variables-types` | Variables, constants and types | `web.js-variables-types.apply` | `productPriceLabel(price, quantity, inStock)` → chaîne `price=…, quantity=…, total=…, available=…` | 4 fixes + 3 générés | Arithmétique de base ; aucun prérequis JavaScript | `const`/`let`, nombres/chaînes/booléens, multiplication vs concaténation, conversion `String(...)`, zéro/décimal |
| 2 | `atlas.js-operators-metrics` | Operators and commercial indicators | `web.js-operators-metrics.apply` | `netRevenue(price, quantity, discountPercent)` → nombre arrondi aux centimes | 4 fixes + 3 générés | Activité 1 ; notion de pourcentage | Opérateurs arithmétiques et précédence, remise en %, `Math.round(net * 100) / 100`, bornes 0 %/100 % |
| 3 | `atlas.js-conditions` | Conditions and decision rules | `web.js-conditions.apply` | `shippingFee(subtotal, member)` → `0` ou `9.9` | 4 fixes + 3 générés | Activités 1–2 ; booléens et comparaisons | `if`/`else`, comparaisons `<=`, `>=`, `===`, seuil inclusif 75, membre, commande vide |
| 4 | `atlas.js-functions` | Functions and reusable calculations | `web.js-functions.apply` | `lineTotal`, `discountAmount`, `finalCharge` (composition) | 4 fixes + 3 générés | Activités 1–3 | Déclaration, paramètres, `return`, fonctions pures, appel d'un helper depuis `finalCharge`, arrondi cohérent |
| 5 | `atlas.js-arrays-objects` | Arrays, objects and loops | `web.js-arrays-objects.apply` | `catalogueValue(items)` → nombre | 4 fixes + 3 générés | Activités 1–4 ; tableaux/objets | Objets `{ name, price, quantity }`, tableaux d'objets, `for...of`/index, accumulateur initial 0, panier vide, stock nul, prix décimaux |
| 6 | `atlas.js-debugging` | Diagnosing and fixing a broken calculation | `web.js-debugging.apply` | `orderStatus(price, quantity, isMember)` → `"priority"` / `"member"` / `"standard"` | 4 fixes + 3 générés | Activités 1–5 | Lire un diagnostic `TypeError` (ligne/colonne), retirer un accès à `null`, calculer le total, corriger `>` en `>=` et `=` en `===`, branches membre/standard |
| 7 (projet) | `atlas.js-order-engine` | Mini-project — Harbor & Pine order engine | 5 compétences : variables/types, opérateurs, conditions, fonctions, tableaux/objets | `calculateSubtotal(items)`, `discountRate(customer, subtotal)`, `shippingCost(subtotal, customer)`, `calculateOrder(order)`, `validateOrder(order)` | 16 fixes + 5 générés | Activités 1–5 du Module 2 | Commande `{ items, customer: { member } }`, sous-total, remises membre/non-membre (150/200), livraison (0, membre, 75), total arrondi, validation booléenne sans exception |

### Règles métier du mini-projet (contrat explicite)

- `calculateSubtotal(items)` : somme de `price * quantity` sur `items` ; tableau vide → `0`.
- `discountRate(customer, subtotal)` : membre → `0.15` si `subtotal >= 150`, sinon `0.10` ; non-membre → `0.05` si `subtotal >= 200`, sinon `0`.
- `shippingCost(subtotal, customer)` : `0` si `subtotal === 0`, si `customer.member === true`, ou si `subtotal >= 75` ; sinon `9.9`.
- `calculateOrder(order)` : réutilise `calculateSubtotal`, `discountRate`, `shippingCost` ; `Math.round((subtotal - subtotal * rate + shipping) * 100) / 100`.
- `validateOrder(order)` : `true` uniquement pour un objet non nul non-tableau, avec `items` tableau et `customer` objet non nul non-tableau dont `member` est booléen ; chaque article est un objet non nul non-tableau avec `price` nombre fini `>= 0` et `quantity` nombre fini entier `> 0`. Un tableau `items` vide est valide. Toute donnée invalide retourne `false` sans lever d'exception.

Chaque activité fournit en anglais : objectifs, prérequis, explication, exemple guidé (code + sortie attendue + note), brief/tâches, code de départ, 3 indices progressifs, code et explication de la solution de référence, tests pédagogiques décrits, compétence et référentiel. Tous les codes officiels et starters restent dans `atlas-js-sync-subset@1`.

## 3. Matrice activités / contrôles / compétences

Portes communes à tous les référentiels : `sync-subset` et `observations-valid` (2 contrôles de porte). Un contrôle spécifique passe si tous les scénarios qui lui sont associés (fixes et générés) passent ; une compétence n'est démontrée que si **tous** les contrôles qui lui sont explicitement associés passent. Pour les activités 1–6, la compétence unique est associée à tous les contrôles spécifiques de l'activité (le tableau liste ces contrôles).

| Activité / projet | Contrôles spécifiques | Compétence(s) et mapping `skillChecks` |
|---|---|---|
| `atlas.js-variables-types` | `variables-typed-output`, `variables-zero-boundaries` | `web.js-variables-types.apply` → les 2 contrôles |
| `atlas.js-operators-metrics` | `operators-commercial-formula`, `operators-boundary-discount`, `operators-rounding-cents` | `web.js-operators-metrics.apply` → les 3 contrôles |
| `atlas.js-conditions` | `conditions-threshold-boundaries`, `conditions-membership-rule`, `conditions-zero-order` | `web.js-conditions.apply` → les 3 contrôles |
| `atlas.js-functions` | `functions-line-total`, `functions-discount-helper`, `functions-composition` | `web.js-functions.apply` → les 3 contrôles |
| `atlas.js-arrays-objects` | `arrays-catalogue-sum`, `arrays-empty-catalogue`, `arrays-mixed-stock` | `web.js-arrays-objects.apply` → les 3 contrôles |
| `atlas.js-debugging` | `debugging-priority-rule`, `debugging-boundary-rule`, `debugging-membership-branch` | `web.js-debugging.apply` → les 3 contrôles |
| `atlas.js-order-engine` | `project-subtotal`, `project-discount-rate`, `project-shipping-cost`, `project-order-total`, `project-order-validation` | `web.js-variables-types.apply` → `project-order-validation`, `project-order-total` ; `web.js-operators-metrics.apply` → `project-subtotal`, `project-discount-rate`, `project-order-total` ; `web.js-conditions.apply` → `project-discount-rate`, `project-shipping-cost` ; `web.js-functions.apply` → `project-order-total`, `project-order-validation` ; `web.js-arrays-objects.apply` → `project-subtotal` |

Le projet démontre donc les compétences de façon partielle : un moteur dont `calculateSubtotal`, `discountRate` et `shippingCost` fonctionnent mais dont `calculateOrder` et `validateOrder` restent incomplets produit `status: "failed"`, `outcome: "partial"`, `demonstratedSkills: ["web.js-conditions.apply", "web.js-arrays-objects.apply"]` et les autres compétences `not-demonstrated`, sans masquer les contrôles en échec.

## 4. Scénarios et correction hôte

- **Scénarios fixes** : 4 par activité (valeurs standards, zéros, décimales, seuils, branches, panier vide, erreur de diagnostic) et 16 pour le projet (toutes les branches de remise/livraison, sous-total vide, total régulier/membre, validation valide/vide/quantité nulle/client manquant).
- **Scénarios générés** : 3 par activité et 5 pour le projet (un par famille de contrôle du projet), bornés (prix en quarts/demi-euros, quantités entières bornées, tailles de paniers 1–5, remises et seuils bornés, ordres invalides limités à 6 mutations), déterministes pour une graine (`ATLAS_JS_CURRICULUM_DEFAULT_SEED = 20261220`, option `{ seed }` entière non signée 32 bits), distincts des cas fixes. Chaque plan expose `seed`, `fixedScenarioCount`, `generatedScenarioCount`.
- **Attendus côté hôte uniquement** : les formules de référence vivent dans `academy/atlas/js-curriculum.mjs` (origine Academy). Le Worker reçoit seulement `code`, `entry`, `args`, `clicks`, `observeIds` ; aucun attendu, aucune graine, aucune notation ne quittent l'hôte. Les scénarios de type nombre/chaîne/booléen sont comparés strictement (`===`) après contrôle du type borné ; les messages d'échec sont lisibles (`Test failed — expected …, obtained …`).
- **Intégrité du résumé** : liste attendue explicite (`expectedScenarios`), exactement un résultat valide par scénario attendu, identifiants inconnus/doublons/manquants/supplémentaires/malformés/`checkId` divergent/statuts incompatibles → résumé `not-evaluated` avec `integrity.ok=false`, contrôles et compétences `not-evaluated`, jamais de faux succès. Les métadonnées ne peuvent pas écraser les champs canoniques.

## 5. Résultats, aides et distinction des statuts

| Situation | Résultat technique / pédagogique | `status` global | `outcome` |
|---|---|---|---|
| Exécution libre `Run` (sans `Run tests`) | Diagnostic d'exécution borné du Runner ; jamais un résultat d'évaluation Module 2 | sans objet | `free-execution` (`Free execution only — not an evaluation`) |
| Tous les scénarios réussis, aucun indice ouvert dans l'onglet | Réussite autonome expérimentale | `passed` | `independent` (`Solved on your own`) |
| Tous les scénarios réussis, au moins un indice ouvert avant l'évaluation | Réussite avec assistance | `passed` | `with-help` (`Solved with guidance`) |
| Au moins un scénario en échec et au moins un scénario réussi (ou compétence démontrée) | Réussite partielle / contrôles en échec visibles | `failed` | `partial` (`Partial completion…`) |
| Tous les scénarios en échec, aucune compétence démontrée | Échec | `failed` | `failed` (`Not yet complete`) |
| Hors sous-ensemble, erreur de syntaxe, timeout, Stop, limite, erreur Runner/protocole | Résultat non évalué, aucun test réussi | `not-evaluated` | `not-evaluated` (`Not evaluated`) |

Les 3 indices progressifs sont affichés un par un ; le compteur d'indices utilisés dans l'onglet est conservé par activité (mémoire uniquement, jamais sauvegardé) et n'est pas réinitialisé silencieusement par Reset/chargement du starter. Ouvrir un indice après un résultat affiché ne réécrit pas ce résultat ; il s'applique à la prochaine évaluation. `Run` est une exécution libre sans résultat pédagogique ; `Run tests` Module 2 est distinct du `Run tests` des pilotes expérimentaux, et les deux restent dans des panneaux séparés.

## 6. Référentiels, compétences et intégration durable différée

Les référentiels `atlas:atlas.js-*@1` sont versionnés, gelés et testés (`js-curriculum.test.mjs`). La politique est `atlas-js-module2-experimental@1`, `durableCredit: false`. Ils ne sont **pas** ajoutés à `ATLAS_SKILLS` (12), `ATLAS_WORK_ITEMS` (14) ni `ATLAS_EVALUATION_REFERENTIALS` (14) de `contract.mjs` ; aucune écriture IndexedDB/localStorage/sessionStorage/passeport/sauvegarde n'est effectuée. Les identifiants restent compatibles avec le format `atlas:<activityId>@<version>` pour une future mission de persistance/attribution durable.

**Correspondance curriculaire préparée (non appliquée dans cette mission)** : `curriculum/atlas.json` (11 concepts, `javascript-dom` et `interactive-web-apps` encore `practice-planned`) et l'inventaire mobile restent inchangés. Les unités mobiles réelles déjà présentes dans l'inventaire (`js-start-1` à `js-start-6`, `web-4`, `web-js-2` à `web-js-4`) préparent les notions du Module 2 ; leur rattachement formel aux nouveaux concepts/compétences et le statut de pratique Academy seront proposés dans une revue de curriculum dédiée, avec `reviewedBy` explicites, sans inventer d'identifiants. Le passeport durable, les sauvegardes et la rétention restent hors périmètre.

## 7. Limites et décisions à valider

1. **Évaluation locale non antifraude** : le code du générateur, la graine par défaut et les tests sont publics/localement inspectables ; une table codant toutes les entrées fixes et générées par défaut pourrait satisfaire les tests. Les scénarios générés renforcent la couverture pédagogique et le rejet des constantes/tables limitées aux fixes ; ils ne constituent pas une certification inviolable et aucun crédit durable n'est produit.
2. **Preuve non formelle** : le sous-ensemble `atlas-js-sync-subset@1`, le profil d'évaluation QuickJS et le verrouillage runtime sont des défenses en profondeur testées, pas une preuve formelle de sécurité ni un audit exhaustif du moteur.
3. **Hors périmètre Module 2** : DOM, événements, `innerHTML`, réseau, stockage, timers, `Promise`/`async`/`await`, classes, modules ES, frameworks et paiement réel restent hors du parcours ; les pilotes de diagnostic séparés conservent leur démonstrateur DOM virtuel sous contrat d'exécution.
4. **Décisions à valider par la direction** : poursuite du contenu (activités suivantes, revue pédagogique humaine), extension éventuelle du sous-ensemble synchrone si un futur exercice l'exige (à documenter et approuver avant toute introduction), intégration durable des référentiels/compétences dans `curriculum/atlas.json`, le stockage IndexedDB, les sauvegardes et le passeport lors d'une mission dédiée, et arbitrage de la réserve packaging QA6 JSI-005 (les fichiers sous `academy/atlas/` seraient copiés par `build-qa.py` s'il était lancé sur ce HEAD ; aucun outil/épingle/workflow modifié).
5. **Validation** : Playwright Chromium/Firefox/WebKit ; WebKit n'est pas Safari physique ; Safari physique, mobile, lecteurs d'écran et recette humaine indépendante restent à réaliser. Les logs/rapport de mission sont dans `ATLAS-JS-CURRICULUM-01-REPORT.md` et `ATLAS-JS-CURRICULUM-01-logs/`.
