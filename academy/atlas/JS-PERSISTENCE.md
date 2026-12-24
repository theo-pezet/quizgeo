# ATLAS — persistance locale du Module 2 JavaScript (édition durable `@3`) et du Module 3 DOM (édition durable `@5`, historique durable `@4` et expérimental `@3/@2/@1`)

> **Mise à jour ATLAS JS DOM SKILL PASSPORT REVIEW 01 (2026-12-24, JSDOM-PASS-001) :** l'édition courante Module 3 est `atlas-js-module3@5` / politique `atlas-js-module3-durable@5` (7 référentiels @5, 35 entrées avec @4 durable gelé et @3/@2/@1). La correspondance projet `web.js-dom-select.apply` exige `cart-empty-state` + `cart-add-updates`. Les tentatives @4 restent persistées/validées intactes, mais la projection applique la règle explicite d'éligibilité JSDOM-PASS-001 (au moins un scénario passé non vide pour créditer la sélection @4 ; sinon nouvelle évaluation @5 requise, autres compétences conservées). Aucun format de document/sauvegarde changé. Voir §9.
**Date :** 2026-12-24 (mise à jour ATLAS JS DOM SKILL PASSPORT 01 ; missions précédentes 2026-12-21/23)
**Mission :** ATLAS JS PERSISTENCE 01, revue 01, ATLAS JS SKILL PASSPORT 01, ATLAS JS DOM PERSISTENCE 01 et ATLAS JS DOM SKILL PASSPORT 01.
> **Mise à jour ATLAS JS DOM SKILL PASSPORT 01 (2026-12-24) :** l'édition courante Module 3 devient `atlas-js-module3@4` / politique `atlas-js-module3-durable@4` avec `durableCredit: true` pour sept référentiels `@4` ; les `@3` (`persisted: true, durableCredit: false`) et `@2/@1` restent gelés (28 entrées). Les tentatives Module 3 `@4` confirmées avec portes et contrôles mappés réussis créditent le passeport local (24 compétences), le projet partiel seulement ses compétences démontrées, tandis que `@1/@2/@3` restent expérimentales et non créditées. Voir §8. Les sections qui suivent conservent le détail historique des éditions précédentes.
**Contrat de stockage :** `atlas-js-persistence@2` (`ATLAS_JS_STORAGE_CONTRACT` dans `academy/atlas/js-storage.mjs`, référencé par `contract.mjs` sous `ATLAS_JS_STORAGE_REFERENCE`), évolution additive du contrat `atlas-js-persistence@1` du Module 2.
**Schéma de section :** `skilltrail.atlas.javascript` version `2` (`ATLAS_JS_STATE_SCHEMA` / `ATLAS_JS_STATE_VERSION`), intégré au document `skilltrail.atlas` version `2`. La version `2` ajoute la sous-section isolée `module3` (`schema: "skilltrail.atlas.javascript.module3"`, version `1`) et la préférence `preferences.lastScope` (`module2`/`module3`). Un état JavaScript v1 est migré additivement en mémoire vers v2 (sous-section `module3` vide, préférence `lastScope: "module2"`) ; un état v3+ est refusé intact.
**Portée :** persistance locale uniquement, activée avec le double opt-in loopback existant `?atlas=1&atlas-js=1` et une configuration Runner locale valide. Depuis ATLAS JS SKILL PASSPORT 01, l'édition `atlas-js-module2@3` et la politique `atlas-js-module2-durable@3` projettent les tentatives `@3` confirmées dans le Skill passport local ; les référentiels expérimentaux `@1`/`@2` restent un historique non crédité. Depuis ATLAS JS DOM PERSISTENCE 01, les brouillons, révisions, tentatives évaluées, résultats individuels, indices/solutions et dernière activité des sept items Module 3 sont persistés localement dans `javascript.module3` (édition `atlas-js-module3@3`, politique `atlas-js-module3-experimental@3`, référentiels `atlas:atlas.js-dom-*@3` `persisted: true`, `durableCredit: false`) et inclus dans les sauvegardes natives/globales v2 ; ils ne créditent jamais le passeport. Aucun changement du sous-ensemble JavaScript, du Runner, de la CSP ou du sandbox, aucun nouveau module pédagogique, aucune activation publique, aucun backend, aucune dépendance supplémentaire.

Contrats liés : `atlas-js-curriculum@1` (évaluation), `atlas-js-curriculum-assistance@1` (événements d'assistance, partagés par les deux modules), `atlas-js-sync-subset@1` (sous-ensemble synchrone inchangé), `atlas-js-execution-contract@1`, édition `atlas-js-module2@3`, politique durable `atlas-js-module2-durable@3`, référentiels courants `atlas:atlas.js-*@3` ; éditions `@2`/`@1`, politiques `atlas-js-module2-experimental@2`/`@1` et référentiels `@2`/`@1` restent gelés et non crédités. Module 3 : contrat `atlas-js-dom-curriculum@1`, édition `atlas-js-module3@3`, politique `atlas-js-module3-experimental@3`, sept référentiels courants `atlas:atlas.js-dom-*@3` et quatorze entrées gelées `@2`/`@1` dans `ATLAS_JS_DOM_REFERENTIALS` (21 entrées).

**ATLAS JS PERSISTENCE REVIEW 01 (2026-12-21, historique `@2`) :** corrige JSP-001 (validation/recalcul des tentatives contre les référentiels gelés, refus des sauvegardes natives/globales incohérentes), JSP-002 (indices distincts / événements historiques / consultations plafonnées à 99, sans suppression d'événements fusionnés), JSP-003 (rétention séparée des brouillons ordinaires - 40 - et des révisions `check` de preuve, jamais supprimées par autosave/fusion, refus explicite aux limites globales) et LOT D (assistance non confirmée conservée en mémoire/secours et jamais transformée silencieusement en preuve autonome confirmée). Depuis JS SKILL PASSPORT 01, le plan complet est recalculé pour `@3` ; `@2`/`@1` conservent leurs comptages/contrôles gelés et ne créditent jamais. Détails : `ATLAS-JS-PERSISTENCE-REVIEW-01-REPORT.md`, logs associés.

## 1. Réutilisation de l'architecture ATLAS existante

Aucun moteur de stockage indépendant n'est créé. La persistance JavaScript réutilise la base IndexedDB dédiée ATLAS **`skilltrail-atlas`**, le magasin **`kv`** et le même moteur transactionnel que les Modules 0–1 :

- clé `state` : `{ text, rev }` — document `skilltrail.atlas` **v2** sérialisé (section `javascript` incluse) ;
- clé `meta` : `{ schema: "skilltrail.atlas", version: 2, rev, createdAt, updatedAt }` ;
- une seule transaction IndexedDB écrit `state` **et** `meta` (même transaction, même contrôle de révision `rev`, même file de promesses sérialisée, même confirmation après `transaction.oncomplete`) ;
- mêmes limites UTF-8 réelles d'état (4 000 000 octets) et de sauvegarde native indentée (5 000 000 octets) ; une écriture JavaScript qui dépasse une limite est refusée avant transaction, sans troncature, et le document enregistré reste inchangé ;
- même verrou d'onglet partagé (`navigator.locks` / verrou shell) : un second onglet est **Read-only**, ne persiste aucune écriture JavaScript et propose la reprise explicite (`Resume saving here`) ;
- mêmes états d'interface : `Saving…`, `Saved on this device.`, `Not saved`, `Read-only`, `Storage error` ; jamais `Saved` avant la confirmation de la transaction ;
- repli mémoire honnête si IndexedDB est indisponible ou illisible : `confirmedSnapshot().javascript` reste vide, aucune tentative optimiste n'est confirmée.

Les brouillons HTML/CSS historiques, leurs révisions, tentatives et événements d'aide restent dans les mêmes collections et inchangés. La migration du document `skilltrail.atlas` v1 vers v2 est **additive et en mémoire** (`migrateAtlasStateDocument` ajoute `javascript: createAtlasJsData()` sans muter l'entrée) ; la persistance v2 a lieu au premier write confirmé. Un document ou une base créés par une version future sont refusés (`AtlasNewerVersionError` / version plus récente) et laissés intacts. Au niveau de la section JavaScript, `migrateAtlasJsData` ajoute de la même manière `module3` vide et `preferences.lastScope: "module2"` à un état v1 ; un état v3+ est refusé intact. Voir §7 pour le contrat `atlas-js-persistence@2` et le modèle Module 3.

---

## 2. Modèle versionné (`skilltrail.atlas.javascript` v1 historique, v2 courant)

Le contrat historique `atlas-js-persistence@1` / schéma JS **v1** couvrait le seul Module 2 ; le modèle décrit dans cette section reste valide pour les données Module 2, désormais portées par le schéma JS **v2** (mêmes collections au niveau supérieur, plus `module3` et `preferences.lastScope`). Voir §7 pour le schéma v2 complet.

```json
{
  "schema": "skilltrail.atlas.javascript",
  "version": 1,
  "drafts": {
    "atlas.js-variables-types": {
      "code": "function productPriceLabel(price, quantity, inStock) { … }",
      "updatedAt": "2026-12-21T10:00:00.000Z"
    }
  },
  "revisions": {
    "atlas.js-variables-types": [
      { "id": "atlas-js-check-…", "at": "2026-12-21T10:00:00.000Z", "kind": "check", "code": "…" }
    ]
  },
  "attempts": [
    {
      "id": "atlas-js-attempt-…",
      "activityId": "atlas.js-variables-types",
      "version": 3,
      "evaluationRef": "atlas:atlas.js-variables-types@3",
      "contract": "atlas-js-curriculum@1",
      "moduleVersion": "atlas-js-module2@3",
      "policy": "atlas-js-module2-durable@3",
      "at": "2026-12-21T10:00:00.400Z",
      "seed": 20261220,
      "codeRevisionId": "atlas-js-check-…",
      "status": "passed",
      "outcome": "with-help",
      "assistance": "with-help",
      "hintsUsed": 1,
      "solutionConsulted": true,
      "solutionConsultations": 1,
      "assistanceEventIds": ["atlas-js-help-…", "atlas-js-help-…"],
      "passedCount": 7,
      "failedCount": 0,
      "notEvaluatedCount": 0,
      "total": 7,
      "fixedScenarioCount": 4,
      "generatedScenarioCount": 3,
      "reasonCode": null,
      "gates": { "sync-subset": "passed", "observations-valid": "passed" },
      "checks": [{ "id": "sync-subset", "kind": "gate", "status": "passed" }],
      "skills": [{ "id": "web.js-variables-types.apply", "status": "demonstrated" }],
      "results": [
        {
          "scenarioId": "…", "label": "…", "status": "passed", "reasonCode": null,
          "expectedDisplay": "…", "observedDisplay": "…", "explanation": "…",
          "technical": "", "generated": false, "checkId": "variables-typed-output"
        }
      ]
    }
  ],
  "assistanceEvents": [
    {
      "id": "atlas-js-help-…",
      "schema": "atlas-js-curriculum-assistance@1",
      "moduleId": "module2-javascript-fundamentals",
      "itemId": "atlas.js-variables-types",
      "evaluationRef": "atlas:atlas.js-variables-types@3",
      "itemVersion": 3,
      "edition": "atlas-js-module2@3",
      "policy": "atlas-js-module2-durable@3",
      "kind": "hint-opened",
      "hintIndex": 1,
      "sequence": 0,
      "at": "2026-12-21T09:59:50.000Z",
      "assistance": true,
      "durable": true,
      "persisted": true
    }
  ],
  "preferences": { "lastActivityId": "atlas.js-variables-types" }
}
```

### Champs et invariants

- **Brouillons (`drafts`)** : un brouillon courant par activité ou mini-projet Module 2 (`atlas.js-*`), `{ code, updatedAt }`. Code borné à `ATLAS_LIMITS.jsCodeChars` = **12 000 caractères**, date ISO 8601 réelle. Le code est une chaîne non fiable : il n'est **jamais exécuté** à la lecture, à la restauration, à l'import ou à la fusion.
- **Révisions (`revisions`)** : listes chronologiques par activité, `{ id, at, kind, code }`, `kind` parmi `autosave`, `check`, `import`, `manual`, `restore`, `start`. Les autosaves espacés de moins de `autosaveMergeMs` (120 s) se regroupent dans la dernière révision `autosave`. Chaque `Run tests` crée une révision `check` distincte dont l'identifiant est `codeRevisionId` de la tentative, dans la même transaction. **Politique de rétention distincte (ATLAS JS PERSISTENCE REVIEW 01 — JSP-003) :** les **révisions ordinaires** (`autosave`, `manual`, `import`, `restore`, `start`, et toute révision non référencée par une tentative) sont plafonnées à **40 par activité** (`ATLAS_LIMITS.jsRevisionsPerWork`) ; les révisions `check` référencées par une tentative évaluée sont des **révisions de preuve** conservées séparément, jamais retirées par une autosauvegarde, une révision ordinaire ou une fusion. Les preuves sont bornées par le plafond global de 5 000 tentatives et par la limite d'état de 4 000 000 octets UTF-8 ; à limite atteinte, l'écriture est refusée explicitement (message invitant à exporter/archiver), sans suppression silencieuse. Listes triées, dates non décroissantes, identifiants uniques.
- **Tentatives évaluées (`attempts`)** : uniquement créées par le vrai `Run tests` hôte, jamais par `Run` libre, un brouillon, un aperçu ou une simple exécution. Chaque tentative porte activité, version, `evaluationRef` cohérent `atlas:<activityId>@<version>`, contrat/édition/politique, date, graine, `codeRevisionId`, résultats individuels bornés (libellés, affichages, explications, détail technique borné, `checkId`), portes `sync-subset` et `observations-valid`, contrôles, compétences, statut/outcome et assistance utilisée. Toute tentative référence une révision `check` existante de la même activité, antérieure ou égale à sa date, et tous ses événements d'assistance référencés ; aucune référence orpheline n'est acceptée par la validation.
- **Portes, référentiels et cohérence (JSP-001, étendu à `@3`, revue 01)** : la validation ne fait plus confiance aux champs dérivés importés. Pour les référentiels **courants `@3` connus**, elle recalcule le plan gelé pour la graine enregistrée (`getAtlasJsCurriculumPlan`) et vérifie exactement l'ordre et l'identité des scénarios attendus (`scenarioId`, `label`, `generated`, `checkId`, `expectedDisplay`), les nombres de scénarios fixes/générés, les résultats et leurs statuts, les portes, les statuts de contrôles, les compétences dérivées de `skillChecks`, le statut, l'outcome et le `reasonCode`. Le contrat (`atlas-js-curriculum@1`), l'édition (`atlas-js-module2@3`) et la politique (`atlas-js-module2-durable@3`) doivent correspondre au référentiel gelé. Pour les référentiels historiques **`@2` connus**, elle vérifie le **plan historique exact** (scénarios fixes/générés, ordre, identifiants, libellés, `checkId`, `expectedDisplay`, compteurs, résultats/portes/contrôles/compétences) à partir du générateur QA7 gelé dans `academy/atlas/js-curriculum-history.mjs`, indépendamment du contenu et de l'édition courante ; une sauvegarde QA7 authentique reste lisible et toute mutation de scénario est refusée. Pour les référentiels historiques **`@1` connus**, leurs propres édition/politique/comptages/contrôles/compétences gelés sont vérifiés sans reconstruction depuis `@3`. Les références historiques **inconnues** restent structurellement valides (dates, bornes, compteurs, portes/contrôles dérivés des résultats, absence d'orphelins), sans attribution de compétence. Une tentative évaluée (`passed`/`failed`) exige les deux portes `passed` ; une tentative `not-evaluated` exige au moins un scénario non évalué, des portes non toutes `passed`, aucune compétence `demonstrated`, un `reasonCode` non évalué et ne peut jamais devenir une réussite. Une interruption, un timeout, un Stop, une erreur Runner/protocole ou une observation invalide restent `not-evaluated`. `failed` + `partial` est réservé à un échec pédagogique réel avec portes passées. Ces contrôles empêchent les incohérences internes d'une sauvegarde, mais ne rendent pas l'évaluation locale infalsifiable (observations/explications restent des données déclarées par l'hôte).
- **Assistance (`assistanceEvents`)** : événements stockés au schéma `atlas-js-curriculum-assistance@1` (types `hint-opened` avec `hintIndex` 1–3, `solution-consulted` avec `hintIndex: null`), enrichis à l'écriture de `id`, `at`, `sequence`, `durable: true`, `persisted: true`. Indices et solutions restent distincts et cumulés par activité. Un événement déjà enregistré n'est jamais réécrit ni effacé par rechargement, Reset, chargement du starter, changement d'activité, fusion ou restauration ; une consultation de solution ultérieure ne modifie pas rétroactivement une tentative déjà enregistrée (elle s'applique aux tentatives suivantes). **Frontière d'écriture (revue 01 JSP-PASS-002) :** `applyAtlasJsCheck` inclut automatiquement dans toute **nouvelle** tentative tous les événements d'assistance connus de la même activité, datés au plus tard à la tentative (indices et solutions, y compris historiques `@1`/`@2` et références omises par l'appelant), et recalcule compteurs/assistance/outcome en conséquence ; une assistance postérieure reste non rétroactive. La validation de lecture conserve la cohérence des seules références déclarées et ne réécrit jamais une preuve autonome historique : une fusion ultérieure d'un autre historique peut apporter un événement d'aide sans invalider l'ancienne preuve autonome, tandis que toute nouvelle tentative écrite après la fusion inclut cet événement. **Distinction explicite (JSP-002) :** `hintsUsed` compte les **indices distincts** consultés (0–3) ; les événements historiques réels référencés par `assistanceEventIds` peuvent être plus nombreux après fusion (doublons légitimes du même indice, tous conservés et référencés) ; `solutionConsultations` est le compteur de résumé plafonné à 99 alors que les événements `solution-consulted` réels peuvent dépasser 99 (jusqu'à 5 000) sans suppression ; la qualification est `with-help` dès qu'au moins un indice distinct ou un événement de solution est référencé, jamais `independent` dans ce cas.
- **Préférences (`preferences`)** : strictement nécessaires. En v2 : `lastActivityId` (`null` ou identifiant Module 2 connu), `lastScope` (`module2`/`module3`, portée active restaurée au rechargement) et `module3.preferences.lastActivityId` (`null` ou identifiant Module 3 connu). Aucune autre préférence, aucun historique de navigation. Voir §7.
- **Validation** : `validateAtlasJsData` (pure, `js-storage.mjs`) vérifie schéma, version (`> 1` refusée comme écrite par une version plus récente ; `< 1` refusée sans migration enregistrée), champs autorisés, limites, dates, unicité, cohérence des compteurs, des portes, des scénarios, des référentiels gelés (`@3`/`@2`/`@1`), des références révision ↔ tentative et assistance ↔ tentative, et absence de doublons y compris entre sections via `validateAtlasStateStructure`. Les sauvegardes natives et globales incohérentes sont donc refusées avant toute écriture (`parseAtlasBackup`, `parseGlobalBackup`, `previewAtlasMerge`/`mergeAtlasBackup`).

### Limites (`academy/atlas/limits.mjs`)

| Limite | Valeur |
|---|---:|
| Code JavaScript par brouillon ou révision | 12 000 caractères |
| Révisions JavaScript ordinaires (brouillons) par activité | 40 (`jsRevisionsPerWork`) |
| Révisions `check` de preuve référencées par des tentatives | conservées séparément ; bornées par le plafond global de 5 000 tentatives et 4 000 000 octets UTF-8 d'état ; jamais retirées par un brouillon ou une fusion |
| Tentatives JavaScript | 5 000 |
| Événements d'assistance JavaScript | 5 000 |
| Brouillons / historiques par élément | 100 |
| Taille totale du document `state` | 4 000 000 octets UTF-8 réels |
| Taille de sauvegarde native indentée | 5 000 000 octets UTF-8 réels |
| Regroupement d'autosaves | 120 s |

Les limites JavaScript s'ajoutent aux limites HTML/CSS existantes dans le même document. Un dépassement est refusé avec un message explicite ; la version enregistrée précédente reste intacte.

---

## 3. Cycle de vie et interface (LOT B / LOT C / LOT D / LOT G)

- **Portée éditeur** : `editorScope === "module2"` (activités et mini-projet Module 2) autosauvegarde le code, les révisions, les tentatives et l'assistance. Les contextes `pilot` (sélection pilote, starter pilote, `Run tests` pilote, démo) restent en mémoire d'onglet uniquement : ils n'écrivent aucun brouillon, aucune révision, aucune tentative et aucune assistance dans la base ATLAS. Les tests navigateur pilotes existants vérifient que la base et `sessionStorage` restent inchangés.
- **Autosave** : la saisie Module 2 planifie un brouillon (révision `autosave`, coalescée) via la même file transactionnelle ; le statut passe par `Saving…`, puis `Saved on this device.` uniquement après commit confirmé. En cas de quota/erreur/interruption/lecture seule, l'état réel est `Storage error` ou `Read-only` avec `Not saved` ; le code reste dans l'éditeur et dans `sessionStorage` (`skilltrail.atlas.js.draft`) pour reprise, et la tentative optimiste n'entre jamais dans `confirmedSnapshot()`.
- **Chargement initial** : si `lastActivityId` est enregistré, l'activité correspondante est restaurée avec son brouillon sauvegardé ; sinon le starter est affiché. Un brouillon sauvegardé n'est jamais remplacé silencieusement par le starter. Le chargement du starter Module 2 conserve le code précédent comme révision avant d'enregistrer le starter ; il est indisponible en lecture seule/erreur de stockage afin de ne pas écraser le travail courant.
- **Changement d'activité** : le brouillon en attente de l'activité quittée est vidé vers la base avant le changement (même transaction) ; chaque activité a ses propres brouillons, révisions, tentatives et événements. Les indices et solutions déjà comptés pour une activité ne sont jamais remis à zéro par le changement d'activité.
- **Restaurer une révision** : `Restore` sur une révision de l'historique conserve le code courant comme nouvelle révision avant d'enregistrer le code restauré comme révision `restore` ; indisponible en lecture seule/erreur de stockage. Le code restauré n'est pas exécuté.
- **`Run tests` Module 2** : capture le code, la graine, l'assistance et les identifiants d'événements ; le résultat live n'est affiché qu'après le retour du Runner. La persistance atomique (`applyAtlasJsCheck` dans la même transaction) écrit la révision `check`, la tentative et le brouillon. Si la persistance échoue, l'interface affiche `Not saved`, la tentative live reste un diagnostic non confirmé et n'apparaît pas dans l'historique confirmé. Un `Run tests` interrompu/périmé/non évalué n'est jamais transformé en réussite.
- **Assistance** : l'ouverture d'un indice ou de la solution crée un événement stocké (ou le met en attente dans `sessionStorage`, clé `skilltrail.atlas.js.pending-assistance`, si la persistance est indisponible/lecture seule, puis le rejoue à la reprise). Un événement antérieur au rechargement/reprise est associé aux nouvelles tentatives de la même activité (validation à `itemId` identique), sans réécrire les tentatives antérieures. Une tentative enregistrée référence exactement les événements qui la précèdent ; `hintsUsed` (indices distincts) et `solutionConsultations` (plafonné à 99) sont recalculés depuis ces références, tandis que la liste `assistanceEventIds` conserve le nombre réel d'événements historiques (indices dupliqués et solutions au-delà de 99 inclus). **ATLAS JS PERSISTENCE REVIEW 01 — LOT D :** un événement d'assistance non confirmé est conservé en mémoire d'onglet même si `sessionStorage` échoue ; si `sessionStorage` refuse l'écriture, une clé de secours `localStorage` (`skilltrail.atlas.js.pending-assistance.fallback`) n'est utilisée que dans ce cas d'urgence et supprimée dès que l'événement est confirmé. Avant d'enregistrer une tentative, `persistJsEvaluation` rejoue/vidage les événements en attente dans IndexedDB ; si l'assistance ne peut toujours pas être confirmée (lecture seule, erreur IndexedDB, stockages indisponibles), la tentative est refusée (`Not saved`) et n'apparaît jamais comme preuve autonome confirmée. `Resume saving here` vérifie qu'aucune assistance en attente ne serait perdue au rechargement ; sinon la reprise est mise en pause avec un message explicite. **Limite propre au stockage local :** si IndexedDB, `sessionStorage` et `localStorage` sont tous indisponibles au moment de la consultation, l'événement ne vit qu'en mémoire de l'onglet ; il bloque la confirmation dans cet onglet, mais un rechargement/fermeture manuel l'efface (aucun stockage local ne permet alors de le retrouver). Aucune remise à zéro opportuniste : seuls des événements persistés explicites sont comptés, et ils ne disparaissent jamais silencieusement.
- **Historique et transparence** : le panneau `Saved Module 2 work` affiche la disponibilité du stockage local, le nombre de révisions ordinaires/40 et de révisions de preuve retenues (total), le nombre de tentatives, l'historique des révisions (avec `Restore`), les tentatives enregistrées avec date, version du référentiel, graine, statut/outcome, portes, résultats individuels, indices distincts et événements historiques, consultations de solution et événements historiques, compteurs d'assistance sauvegardés. L'interface est en anglais, cohérente avec les conventions ATLAS. La réussite est présentée comme un historique de pratique locale : les tentatives `@3` confirmées peuvent créditer les compétences JavaScript dans le passeport local (preuve de pratique persistée, jamais une certification professionnelle) ; les référentiels expérimentaux `@1`/`@2` restent un historique non crédité et la rétention n'est pas évaluée.

### États et récupération

| État | Affichage | Effet |
|---|---|---|
| Transaction en cours | `Saving…` | Aucune confirmation avant `transaction.oncomplete` ; le snapshot confirmé n'avance pas |
| Transaction confirmée | `Saved on this device.` | `confirmedSnapshot()` et historique mis à jour |
| Échec quota / interruption / validation / transaction | `Not saved` + `Storage error` | Document enregistré intact, code conservé à l'écran et en sessionStorage, aucune tentative optimiste confirmée |
| Second onglet / verrou | `Read-only` + `Not saved` | Lectures autorisées, aucune écriture ; reprise explicite `Resume saving here` après fermeture de l'écrivain ; brouillons/assistance en attente rejoués au rechargement comme nouvelles révisions/événements |
| IndexedDB indisponible/illisible | `Storage error` | Repli mémoire non confirmé, aucune écriture sur l'existant |
| Version future / document corrompu | Erreur explicite | Refus sans écrasement, données laissées intactes |

Clés `sessionStorage` strictement limitées à l'onglet : `skilltrail.atlas.js.draft` (brouillons Module 2 non confirmés) et `skilltrail.atlas.js.pending-assistance` (événements d'assistance en attente). Elles ne sont jamais une source durable et ne contiennent que des faits validés/bornés. En cas d'échec d'écriture `sessionStorage`, la clé de secours `localStorage` `skilltrail.atlas.js.pending-assistance.fallback` conserve temporairement les événements d'assistance en attente jusqu'à leur confirmation IndexedDB, puis est supprimée ; en fonctionnement normal, aucune clé ATLAS n'est écrite dans `localStorage`. Si tous les stockages locaux sont indisponibles simultanément, la reprise après rechargement manuel ne peut pas être garantie (limite documentée du stockage local) : la tentative reste refusée dans l'onglet courant et la reprise explicite est bloquée si l'événement n'a pu être copié dans aucun stockage.

---

## 4. Sauvegardes, fusion et compatibilité (LOT E)

### Formats

- **Document interne** : `skilltrail.atlas` **v2**. La section `javascript` v1 est obligatoire dans tout document v2 valide ; la migration v1 → v2 ajoute une section vide.
- **Sauvegarde native ATLAS** : `skilltrail.atlas.backup` **v2**. L'export courant produit v2 et inclut toutes les données HTML/CSS et JavaScript enregistrées ainsi que les modifications en attente couvertes par la confirmation d'export ; format v1 accepté à l'import et migré en mémoire. Un export est refusé si des données JavaScript ou HTML/CSS ne sont pas confirmées/persistées (aucun fichier « complet » si des données sont omises).
- **Sauvegarde globale** : enveloppe `skilltrail.academy.global-backup` **v2** inchangée dans sa structure ; sa section `atlas` accepte désormais une sauvegarde native **v1 ou v2** (validation par `parseAtlasBackup`, conservation de `sourceVersion`). La globale **v1** (3 sections, sans ATLAS) reste strictement inchangée et lisible/importable/exportable en compatibilité QA6.
- **Nouveaux formats** : le format natif ATLAS v2 et la section `javascript` v1 sont explicitement versionnés ; tout format futur devra incrémenter une version et ajouter un migrateur déterministe/testé sans casser la lecture des versions antérieures.
- **Mode JS désactivé** : si le double opt-in JavaScript n'est pas actif mais que des données JavaScript préexistent dans la base ATLAS (cas d'un profil où la fonctionnalité a été utilisée puis désactivée), ces données restent préservées par les lectures/écritures HTML/CSS, les sauvegardes natives et globales v2 les incluent, et les compteurs/previews les signalent. Aucun effacement silencieux n'est effectué.
- **Aucune exécution à l'import** : le code JavaScript importé reste du texte inerte.

### Fusion et conflits

`previewAtlasJsMerge` / `mergeAtlasJsData` (intégrés à `previewAtlasMerge` / `mergeAtlasBackup`, rapport `report.javascript` et `totals`) appliquent les règles additives :

1. Validation complète avant toute écriture ; fichier corrompu, version inconnue ou références invalides → `Nothing imported`, état courant intact.
2. Ajout par identifiant des brouillons, révisions, événements d'assistance et tentatives absents ; doublons canoniquement identiques ignorés (idempotence d'un double import).
3. Tout conflit conserve la version **courante** ; l'entrée entrante n'écrase rien. Les identifiants utilisés dans une autre section (collision croisée) sont signalés en conflit.
4. Une tentative entrante n'est fusionnée que si sa révision `check` référencée existe sans conflit de contenu et que tous ses événements d'assistance référencés se fusionnent sans conflit. Sinon elle est retirée (`dropped`/conflit explicite) — jamais de tentative orpheline.
5. Rétention à la fusion (JSP-003) : les révisions `check` référencées par les tentatives courantes ou entrantes acceptées sont protégées et ne comptent pas dans le plafond des brouillons ordinaires ; seules les **révisions ordinaires** de l'union sont plafonnées à 40 par activité (les plus anciennes retirées, `report.dropped`). Aucune tentative confirmée n'est retirée par ce plafond ; les plafonds globaux (5 000 tentatives, 4 000 000 octets d'état) restent bornants et un dépassement est refusé explicitement. Les conflits de révision/événement référencés sont listés (`js-attempt referenced revision differs`, `js-attempt referenced assistance event differs`, etc.).
6. Préférences : la valeur courante est conservée ; la valeur entrante n'est adoptée que si la courante est `null`.
7. L'écriture n'a lieu qu'après confirmation et dans une transaction `replaceDoc` (état + méta) ; en cas d'échec, base et mémoire restent inchangées.
8. Une sauvegarde native v1 importée sur un état v2 courant fusionne ses données HTML/CSS sans toucher ni supprimer les données JavaScript existantes.

### Matrice de compatibilité sauvegardes / stockage

| Source / cible | Lecture / import | Export | Remarques |
|---|---|---|---|
| Document interne `skilltrail.atlas` v1 (ancienne base ou fichier) | Migré en mémoire vers v2 (section `javascript` vide), données HTML/CSS intactes ; persistance v2 au premier write | Non (l'export courant est v2) | Migration additive non destructive ; source non mutée |
| Document interne `skilltrail.atlas` v2 | Courant, validation stricte sections HTML + JavaScript + unicité croisée | Courant | Section `javascript` requise |
| Document / base v3+ (futur) | Refus explicite `newer version`, données laissées intactes | Refus | Aucune rétrogradation |
| Sauvegarde native `skilltrail.atlas.backup` v1 | Acceptée, migrée en mémoire vers v2 ; réimportée sur état v2 sans perte JS | Non (nouvel export = v2) | Références historiques inconnues conservées sans crédit |
| Sauvegarde native `skilltrail.atlas.backup` v2 | Courante, round-trip exact | Courante | Inclut la section `javascript` |
| Sauvegarde native v3+ | Refusée | Refus | — |
| Sauvegarde globale v1 (3 sections, sans ATLAS) | Toujours lisible/importable/exportable explicitement ; limites historiques QA6 (5 M caractères/section Finance/Python, 20 M octets UTF-8 globaux) | Export de compatibilité dédié | Ne contient jamais ATLAS |
| Sauvegarde globale v2, section `atlas` natif v1 | Acceptée (normalisée en mémoire vers l'enveloppe courante), `sourceVersion: 1` conservé | — | Les données JS existantes côté courant restent préservées |
| Sauvegarde globale v2, section `atlas` natif v2 | Courante | Courante | Compteurs `javascript: { drafts, revisions, attempts, assistanceEvents }` |
| Sauvegarde globale v2, autre version de section ATLAS | Refusée avant écriture | — | Aucune section modifiée |
| Mode JS désactivé, données JS préexistantes | Préservées ; sauvegardes natives/globales v2 les incluent et l'interface le signale | Incluses | Jamais supprimées silencieusement |
| Anciens journaux d'import global v1/v2 | Toujours lus et repris ; l'identité SHA-256 du fichier reste requise | — | Inchangé |

### Migration et rollback

- **Migration ascendante** : v1 → v2 est centralisée dans `migrateAtlasStateDocument` (`academy/atlas/contract.mjs`). Elle est déterministe, sans I/O, sans mutation de l'entrée, ajoute une section `javascript` vide et conserve exactement les faits HTML/CSS. `openAtlasStore` migre en mémoire, vérifie les métadonnées, puis écrit `state`+`meta` v2 à la première transaction confirmée. Aucun script manuel n'est requis.
- **Rollback applicatif** : pour revenir à un code antérieur ne connaissant que `skilltrail.atlas` v1 / natif v1, il faut d'abord exporter les données nécessaires (sauvegarde native v2 lisible seulement par le code v2, ou exporter les brouillons/résultats souhaités) ; un code v1 rencontrant une base/document v2 la refuse explicitement sans l'écraser (aucune rétrogradation automatique). Restaurer l'ancien code avant d'avoir exporté peut donc rendre la base v2 illisible pour lui, mais ne la corrompt pas ; le retour au code v2 retrouve les données intactes. Les sauvegardes natives v1 et globales v1 restent lisibles par les deux générations.
- **Rollback de données** : restaurer une sauvegarde native v1 sur un état v2 n'efface pas les données JavaScript (fusion additive) ; pour repartir d'un état réellement vierge, utiliser un profil vierge ou importer une sauvegarde v2 maîtrisée. Aucune opération de rollback ne supprime silencieusement des faits.

---

## 5. Passeport durable et crédit JavaScript

Depuis **ATLAS JS SKILL PASSPORT 01**, la section `javascript` est projetée dans le passeport local pour les seuls faits durables `@3` :

- `creditedSkills(state)` et `atlasEvidence(state)` parcourent aussi `state.javascript.attempts`. Seuls les référentiels gelés avec `durableCredit: true` (`atlas:atlas.js-*@3`, édition `atlas-js-module2@3`, politique `atlas-js-module2-durable@3`) peuvent créditer une compétence. Les `@1`/`@2` restent dans l'historique et dans `evidence.experimental` (`durable: false`, `experimental: true`) et ne créditent jamais rétroactivement.
- Une tentative `@3` ne crédite que si elle est stockée dans le snapshot IndexedDB confirmé, si les portes `sync-subset` et `observations-valid` sont `passed`, si tous les contrôles mappés à la compétence sont `passed`, si `codeRevisionId` référence une révision `check` valide et si l'historique d'assistance référencé est cohérent (`hint-opened`/`solution-consulted`, compteurs recalculés, aucune référence orpheline). Un timeout, Stop, erreur technique, une exécution libre, un pilote de diagnostic, une tentative non évaluée ou une tentative optimiste non confirmée ne crédite rien.
- Une réussite partielle de mini-projet ne crédite que les compétences dont les contrôles mappés passent ; une consultation de solution rend la tentative `with-help`, jamais `independent` ; une réussite autonome ultérieure peut élever le meilleur niveau sans effacer les compteurs avec aide.
- `atlasEvidence` expose les 18 compétences (`ATLAS_SKILLS`), les résultats de projet JavaScript (dont `atlas.js-order-engine`), l'historique confirmé et `experimental` ; les références inconnues restent dans `unresolved`. La rétention reste non évaluée (`retention.assessed: false`, `Retention not assessed yet`) et aucun crédit n'est présenté comme une certification professionnelle.
- Les sauvegardes natives/globales v2 contenant des tentatives JavaScript créditent après réimport uniquement ces tentatives `@3` confirmées et valides ; un double import est idempotent et n'ajoute aucun crédit ; un conflit conserve la version courante et ne crédite pas la version entrante en conflit. Les sauvegardes historiques restent lisibles et ne créent aucun crédit rétroactif.

## 6. Matrice de défaillances et preuves

| Situation | Comportement | Preuves |
|---|---|---|
| Autosave/restauration après rechargement | Code, activité, indices, solution, révisions et tentatives restaurés depuis IndexedDB | Node `js-persistence.test.mjs`, `storage.test.mjs` ; navigateur `test_atlas_js.py` |
| Quota / transaction interrompue | Aucune confirmation optimiste ; `state`/`meta` inchangés ; brouillon à l'écran et en sessionStorage ; `Not saved`/`Storage error` | `storage.test.mjs` (`JSPERSIST storage`), navigateur |
| Second onglet | `Read-only`, aucune écriture JS, reprise explicite, brouillons/assistance rejoués | `storage.test.mjs`, navigateur |
| Référence inconnue / corrompue / tentative incohérente | Refus de validation avant écriture (contrôles/compétences/scénarios/graine/affichage incohérents) ; références historiques inconnues préservées structurellement sans crédit ; `@1` conservés avec leurs propres édition/politique/comptages | `js-persistence.test.mjs` (JSP-001), `global-backup-v2.test.mjs`, `storage.test.mjs`, navigateur |
| Rétention des preuves (JSP-003) | 40 révisions ordinaires max ; révision `check` et tentative confirmée conservées après 40/100 modifications et après fusion ; aucune référence orpheline ; plafond de tentatives refusé explicitement avec export/archivage | `js-persistence.test.mjs` (JSP-003), `storage.test.mjs`, navigateur `test_persistence_review01_evidence...` |
| Assistance fusionnée (JSP-002) | Aucun événement supprimé ; `hintsUsed` = indices distincts, événements historiques référencés séparés, `solutionConsultations` plafonné à 99, qualification `with-help` ; nouvelle tentative acceptée après fusion | `js-persistence.test.mjs` (JSP-002), navigateur `test_persistence_review01_merged_assistance_ui...` |
| Assistance non confirmée (LOT D) | Mémoire d'onglet + `sessionStorage` + secours `localStorage` si `sessionStorage` échoue ; tentative refusée (`Not saved`) tant que l'assistance n'est pas confirmée ; reprise en pause si l'événement ne peut être conservé ; limite documentée si tous les stockages sont indisponibles + rechargement manuel | `test_atlas_js.py` (`test_persistence_review01_unconfirmed_assistance...`, `...both_assistance_storages...`) |
| Conflits de fusion JS | Version courante conservée ; tentative dépendant d'une révision/événement en conflit non fusionnée | `js-persistence.test.mjs` |
| Double import | Idempotent, 0 ajout | `js-persistence.test.mjs`, `storage.test.mjs` |
| Sauvegardes v1/v2 natives & globales | v1 lisibles/importables, v2 courant, mode JS désactivé préservant/incluant les données JS | `js-persistence.test.mjs`, `global-backup-v2.test.mjs`, navigateur |
| Unicode / limites UTF-8 | Mesure en octets UTF-8 réels, refus sans troncature | `storage.test.mjs`, `js-persistence.test.mjs` |
| Crédit passeport JavaScript | Seules les tentatives `@3` confirmées, portes et contrôles mappés réussis, révision et assistance valides créditent les compétences démontrées ; `@1`/`@2` et références inconnues restent visibles sans crédit ; rétention non évaluée | `js-persistence.test.mjs`, `atlas-js-skill-passport.test.mjs`, `storage.test.mjs`, navigateur `test_atlas_js.py` |

Le contrat est couvert par les tests Node `academy/atlas/js-persistence.test.mjs`, `academy/atlas/storage.test.mjs`, `academy/atlas/atlas.test.mjs`, `academy/atlas/review01-contract.test.mjs`, `academy/global-backup-v2.test.mjs`, `academy/labs.test.mjs`, ainsi que par les tests navigateur `academy/tests/browser/test_atlas_js.py`, `test_atlas.py`, `test_global_v2.py` et `test_backup.py`.

---

## 7. ATLAS JS DOM PERSISTENCE 01 — Module 3 expérimental persisté sans crédit (2026-12-23)

**Contrat :** `atlas-js-persistence@2` (`ATLAS_JS_STORAGE_CONTRACT`), schéma `skilltrail.atlas.javascript` **v2** (état JS v1 historique migré en mémoire), sous-section `module3` (`schema: "skilltrail.atlas.javascript.module3"`, version `1`). Édition courante Module 3 `atlas-js-module3@3`, politique `atlas-js-module3-experimental@3`, sept référentiels `atlas:atlas.js-dom-*@3` (`persisted: true`, `durableCredit: false`) ; les sept `@2` (`atlas-js-module3@2` / `...-experimental@2`) et sept `@1` (`atlas-js-module3@1` / `...-experimental@1`) restent gelés dans `ATLAS_JS_DOM_REFERENTIALS` (21 entrées : `@3` `persisted: true`, `@2`/`@1` `persisted: false` ; toutes `durableCredit: false`). Aucun crédit durable Module 3, aucune modification des référentiels/preuves Module 2 ni des 18 compétences créditées.

### Modèle `javascript` v2

```json
{
  "schema": "skilltrail.atlas.javascript",
  "version": 2,
  "drafts": { "atlas.js-variables-types": { "code": "…", "updatedAt": "ISO" } },
  "revisions": { "atlas.js-variables-types": [] },
  "attempts": [],
  "assistanceEvents": [],
  "preferences": { "lastActivityId": "atlas.js-variables-types", "lastScope": "module2" },
  "module3": {
    "schema": "skilltrail.atlas.javascript.module3",
    "version": 1,
    "drafts": { "atlas.js-dom-updating": { "code": "…", "updatedAt": "ISO" } },
    "revisions": { "atlas.js-dom-updating": [] },
    "attempts": [],
    "assistanceEvents": [],
    "preferences": { "lastActivityId": "atlas.js-dom-updating" }
  }
}
```

- **Isolation stricte :** le Module 2 conserve les collections supérieures (`drafts`, `revisions`, `attempts`, `assistanceEvents`, `preferences.lastActivityId`) ; le Module 3 utilise exclusivement `module3` (`drafts`, `revisions`, `attempts`, `assistanceEvents`, `preferences.lastActivityId`). Les identifiants d'enregistrements (révisions, tentatives, événements) sont uniques entre les deux sous-sections ; chaque activité n'appartient qu'à un module (7 items Module 2, 7 items Module 3). Toute tentative/code Module 3 reste hors des collections Module 2.
- **Mêmes garanties par item :** brouillons (12 000 caractères), révisions (autosave coalescée 120 s, `start`/`manual`/`import`/`restore`/`check` ; 40 révisions ordinaires max/activité, révisions `check` de preuve protégées séparément avec plafond global 5 000 tentatives et 4 000 000 octets d'état), tentatives évaluées issues uniquement du vrai `Run tests` (résultats individuels, portes `sync-subset`/`observations-valid`, contrôles, compétences, statut/outcome, révision `check` référencée), événements d'assistance `atlas-js-curriculum-assistance@1` enrichis à l'écriture (`durable: false`, `persisted: true` pour Module 3 ; `durable: true` pour Module 2) cumulés par activité et jamais oubliés après Reset/navigation/rechargement/fusion, préférence `lastActivityId` par module et `lastScope`.
- **Validation canonique Module 3 (`@3` et `@2`) :** `validateAtlasJsData` recalcule chaque tentative Module 3 de version courante `@3` (`atlas:atlas.js-dom-*@3`) ou historique `@2` (`atlas:atlas.js-dom-*@2`) contre le plan déterministe de sa graine via `getAtlasJsDomPlan(itemId, { seed, version })` et ses référentiels gelés. Elle vérifie item/version/édition/politique/contrat/`evaluationRef`, ordre et identité des scénarios (`scenarioId`, `label`, `generated`, `checkId`, `expectedDisplay`), compteurs fixes/générés, résultats/portes/contrôles/compétences/statut/outcome/`reasonCode` et la cohérence canonique de `observedDisplay` (voir §8), la révision `check` dans la même activité et l'assistance référencée. Pour l'historique `@1`, la validation est **structurelle** : édition/politique/compteurs/contrôles/compétences gelés et cohérence interne des résultats, **sans reconstruction de la liste historique exacte des scénarios** (aucun générateur historique `@1` n'est rejoué). Une copie mutée d'une sauvegarde (scénario, résultat, observation, référence, assistance) est refusée avant toute écriture ; une tentative incomplète ne passe jamais. Cette validation garantit la cohérence interne des données locales, pas l'infalsifiabilité d'une évaluation locale.
- **Assistance et preuves historiques :** les événements Module 2 (`durable: true`) et Module 3 (`durable: false, persisted: true`) partagent le même modèle mais sont validés dans leur module respectif. Une consultation de solution/indice n'est jamais perdue par Reset, changement d'activité, rechargement, fusion ou restauration ; une tentative ultérieure l'inclut automatiquement via `applyAtlasJsCheck`, sans réécrire les tentatives antérieures (une preuve autonome Module 2 antérieure reste valide et créditée). Les limites de compteurs restent distinctes : `hintsUsed` = indices distincts, `assistanceEventIds` conserve tous les événements réels, `solutionConsultations` plafonné à 99 pour le résumé mais événements conservés.
- **Aucun crédit Module 3 :** `creditedSkills` ignore `javascript.module3` ; `atlasEvidence` expose les tentatives Module 3 uniquement dans `experimental` (`module: "module3"`, `durable: false`, `experimental: true`, `creditedSkills: []`, aucun `evidenceId`), avec un compteur `totals.experimental`. Les 18 compétences du passeport et le crédit Module 2 `@3` restent inchangés. L'interface du panneau Module 3 et du passeport indique explicitement que les tentatives sont enregistrées localement mais expérimentales et ne créditent jamais le passeport.

### Cycle de vie, portée et interface

- **Autosave / révisions / restauration du brouillon :** la saisie autosauvegarde dans `module3` avec les états confirmés `Saving…`, `Saved on this device.`, `Not saved`, `Read-only`, `Storage error`. Le changement d'activité ou de portée `module2` ↔ `module3` vide le brouillon en attente avant de restaurer le brouillon/la dernière activité de la portée cible (y compris re-sélection du même item). Le rechargement restaure `lastScope` et l'activité Module 3 avec son brouillon. `loadActivityStarter` et `restoreRevision` conservent le code courant comme révision (dans le module concerné) ; `Run tests` déclenché depuis une autre portée revient à la portée Module 3 et persiste la tentative dans `module3`.
- **Exécution libre :** `Run` libre, les contrôles hôtes manuels Remove/Reset du mini-projet et les pilotes ne créent jamais de tentative, de résultat pédagogique ni de crédit ; seuls le brouillon/la préférence peuvent être enregistrés pour l'activité courante. L'aperçu reste un snapshot sanitisé dans `sandbox=""` avec CSP `script-src 'none'`.
- **Interface :** `#atlasJsDomPersistencePanel` affiche l'état de sauvegarde, l'historique des tentatives (référentiel, version, graine, statut/outcome, résultats, crédit expérimental non crédité), les révisions avec `Restore`, le résumé d'assistance et la mention explicite « saved locally, experimental, no durable credit » ; le sélecteur `#atlasJsDomActivity` garde ses 7 items et son propre historique. Le panneau Module 2 reste séparé et inchangé.

### Sauvegardes, migration et rollback

- **Natif et global v2 :** le document v2 inclut `javascript` v2 avec `module3` ; `parseAtlasBackup`/`exportAtlasBackup`/`mergeAtlasBackup`/`parseGlobalBackup`/`previewGlobalImport`/`mergeAtlasBackup` migrent en mémoire un JS v1 (ajout d'un `module3` vide) sans effacer les données Module 3 existantes. `global-backup.mjs atlasCounts` expose `javascript.module3: { drafts, revisions, attempts, assistanceEvents }` en plus des compteurs Module 2 ; les rapports de prévisualisation/fusion exposent `javascript.module3` (ajouts, doublons, conflits, `dropped`, `totals`) et `academy.mjs` les affiche.
- **Fusion :** règles additives idempotentes par identifiant dans chaque sous-section, identifiants uniques inter-modules ; un conflit conserve la version courante et ne crédite rien ; une tentative entrante dont la révision `check` ou un événement d'assistance référencé est en conflit/retiré est abandonnée (`dropped`), jamais orpheline ; les révisions de preuve restent protégées ; `lastScope` n'est adopté que lorsque la préférence courante est vide (`lastActivityId: null`) et que la portée entrante correspond à des données Module 3. Une sauvegarde Module 2 seule n'efface jamais `module3` et réciproquement.
- **Refus avant écriture :** sauvegarde native/globale corrompue, JS v2 avec scénario/résultat/observation/assistance mutés, version future ou compteurs incohérents → `Nothing imported`/erreur explicite, base et état mémoire inchangés. Double import → 0 ajout, aucune écriture.
- **Migration / rollback :** JS v1 → v2 et sauvegardes natives/globales v1 → v2 sont additives et déterministes en mémoire ; le document v1 est **validé selon son schéma v1 exact** (clés autorisées, préférences `{ lastActivityId }` uniquement, aucune sous-section `module3`, préférences invalides/absentes refusées) avant toute transformation. Un ancien logiciel qui ne connaît que le schéma JS v1 refuse un état/sauvegarde JS v2 (version plus récente) sans l'écraser : rollback applicatif = exporter d'abord une sauvegarde native/globale v2 ou conserver les sauvegardes v1, puis revenir au code v1 ; le retour au code v2 retrouve les données intactes (dont `module3`). Les anciennes sauvegardes restent lisibles et ne créent aucun crédit rétroactif.
- **Preuves :** Node `academy/atlas/js-dom-persistence.test.mjs`, `js-dom-curriculum.test.mjs`, `js-persistence.test.mjs`, `storage.test.mjs`, `global-backup-v2.test.mjs` ; navigateur `academy/tests/browser/test_atlas_js.py` (Module 3 Chromium/Firefox/WebKit, DOM-001, LOT D, `test_dom_persistence_01_native_and_global_backup_restore_revisions_conflicts_and_refusal`), `test_atlas.py`, `test_global_v2.py`. Limites : données locales non synchronisées/non infalsifiables, pas de crédit durable Module 3, pas de test Safari physique.

---

## 8. ATLAS JS DOM PERSISTENCE REVIEW 01 — cohérence des observations et migration JS v1 stricte (2026-12-24)

- **DOM-PERSIST-001 — cohérence canonique des observations Module 3 :** `validateDomAttemptResultsAgainstPlan` vérifie désormais la représentation canonique de `observedDisplay` produite par le correcteur hôte : un résultat `passed` exige `observedDisplay === expectedDisplay` et l'explication canonique exacte (`Expected …; obtained ….`) ; un échec pédagogique `value-mismatch` exige une observation canonique (tokens texte `#id="…"` / `#id=(missing)` dans l'ordre, tokens de classes triés uniques, JSON canonique, clipping aux bornes du correcteur) et une explication `Test failed - …` sans observation identique à l'attendu lorsqu'aucun texte affiché ne peut être tronqué ; un échec `runtime-error` exige `error (<Name>)` et l'explication d'erreur d'exécution ; un résultat `not-evaluated` garde `observedDisplay: "not evaluated"` et une explication `Not evaluated - …`. Les résultats authentiques des sept activités, les variantes générées par plusieurs graines, les échecs réels, les erreurs d'exécution et les non-évaluations techniques restent acceptés ; toute observation contradictoire est refusée avant écriture dans IndexedDB, les sauvegardes natives/globales, l'aperçu et la fusion. **Portée :** cohérence interne des données enregistrées, **pas** une prétention d'infalsifiabilité d'une évaluation locale.
- **DOM-PERSIST-002 — migration JS v1 stricte :** `migrateAtlasJsData` valide d'abord le document historique sous son schéma v1 réel (`migrateAtlasJsData`/`validateAtlasJsHistoricalV1`) : clés exactes (`schema`, `version`, `drafts`, `revisions`, `attempts`, `assistanceEvents`, `preferences`), aucune sous-section `module3` ni `lastScope`, préférences `{ lastActivityId }` uniquement avec `null` ou un identifiant Module 2 connu, contenu Module 2 validé par les règles existantes. Une sauvegarde v1 authentique est migrée additivement (données Module 2 préservées à l'identique, `module3` vide, `lastScope: "module2"`), sans mutation de l'entrée. Une section v1 avec `module3` (même contenant une tentative), des préférences invalides/absentes/clés non autorisées ou une version future est refusée intacte. `validateAtlasJsData`, `previewAtlasJsMerge` et `mergeAtlasJsData` normalisent les entrées v1 valides en mémoire avant aperçu/fusion (et n'altèrent jamais les entrées en cas de refus) ; `parseAtlasBackup`/`parseGlobalBackup` refusent ces sauvegardes avant toute écriture.
- **Précision `@3`/`@2` vs `@1` :** les tentatives Module 3 `@3` (édition courante) et `@2` (édition historique gelée) sont validées contre le plan déterministe par graine dérivé de `getAtlasJsDomPlan(itemId, { seed, version })`. L'historique Module 3 `@1` n'est **pas reconstruit** scénario par scénario : seule sa structure gelée (édition/politique/compteurs/contrôles/compétences et cohérence interne des résultats/assistance) est vérifiée ; aucune reconstruction historique exacte `@1` n'est revendiquée. Les référentiels et preuves Module 2 restent inchangés.
- **Preuves :** `academy/atlas/js-dom-persistence.test.mjs` (`DOM PERSIST review 01 DOM-PERSIST-001`, `… DOM-PERSIST-002`), `academy/global-backup-v2.test.mjs` (`DOM PERSIST review 01 global v2` + refus d'observation mutée), navigateur `test_atlas_js.py` (`test_dom_persistence_01…` : refus natif d'observation contradictoire et de v1 avec `module3`/préférences invalides, import global valide). Détails et résultats exacts : `ATLAS-JS-DOM-PERSISTENCE-REVIEW-01-REPORT.md` et logs associés.


## 8. ATLAS JS DOM SKILL PASSPORT 01 — Module 3 édition durable `@4` (2026-12-24)

- **Édition et référentiels :** `atlas-js-module3@4` / `atlas-js-module3-durable@4`, sept référentiels `atlas:atlas.js-dom-*@4` (`persisted: true`, `durableCredit: true`) ; 28 référentiels gelés au total (`@4` courants + `@3` persistés expérimentaux + `@2`/`@1` non persistés). Les plans et sauvegardes historiques `@3/@2/@1` restent validés contre leur plan gelé ; toute mutation est refusée avant écriture. Les formats `skilltrail.atlas.javascript` v2, `skilltrail.atlas.backup` v2 et `skilltrail.academy.global-backup` v2 sont inchangés.
- **Assistance :** `createStoredAtlasJsAssistanceEvent` marque les événements Module 3 `@4` `durable: true, persisted: true` (les événements `@3` historiques restent `durable: false`) ; `validateStoredAssistanceEvent` vérifie `durable` selon le référentiel gelé de `itemVersion`. `applyAtlasJsCheck`/`canonicalizeAtlasJsAttemptAssistance` appliquent les événements d'aide antérieurs (y compris historiques `@3` ou fusionnés) aux nouvelles tentatives `@4` sans jamais réécrire les tentatives existantes ; Reset, changement d'activité et rechargement ne les effacent pas. La fusion conserve provenance, autonomie antérieure, idempotence et aucune suppression d'événement.
- **Crédit :** `contract.mjs` (`creditedSkills`, `atlasEvidence`) inclut `state.javascript.module3.attempts` ; seules les tentatives `@4` confirmées (snapshot IndexedDB), avec portes `sync-subset` et `observations-valid` réussies, contrôles mappés réussis, révision `check`/assistance cohérentes et statut `demonstrated` créditent. Un projet partiel crédite seulement les compétences mappées démontrées (jamais toutes) ; timeout, Stop, erreur technique, gate en échec, tentative non évaluée, Run libre et pilotes ne créditent rien. Les tentatives `@1/@2/@3` restent dans `experimental` (`module: "module3"`, `durable: false`, `experimental: true`, `creditedSkills: []`) sans rétro-crédit. Une tentative optimiste visible en mémoire sur échec IndexedDB n'entre jamais dans le snapshot confirmé et ne crédite rien.
- **DOM-PERSIST-003 :** `validateDomAttemptResultsAgainstPlan` accepte les noms d'erreur conformes au protocole (`error (<name>)`, nom non vide ≤ 80, parenthèses et autres caractères autorisés), y compris dans les sauvegardes `@3` historiques, tout en refusant les observations/explications forgées.
- **Interface :** panneaux Module 3, historique des tentatives (`durable-local-when-confirmed` vs `experimental-not-credited` pour `@1/@2/@3`), notices de sauvegarde et passeport (24 compétences, projets, historique confirmé et section expérimentale non créditée) reflètent cette distinction ; `curriculum/atlas.json` mappe les six compétences DOM aux IDs mobiles réels, `javascript-dom` est pratiqué et `interactive-web-apps` reste planifié.
- **Preuves :** fixtures authentiques `dom-v3-native-backup-v2.json` et `dom-v3-global-backup-v2.json` (créées avant la présente mission avec l'édition `@3`) restaurées sans crédit rétroactif ; tests Node et navigateur Chromium/Firefox/WebKit détaillés dans `ATLAS-JS-DOM-SKILL-PASSPORT-01-REPORT.md` et `ATLAS-JS-DOM-SKILL-PASSPORT-01-logs/`.


## 9. ATLAS JS DOM SKILL PASSPORT REVIEW 01 — JSDOM-PASS-001 et Module 3 durable `@5` (2026-12-24)

- **Édition et référentiels :** `atlas-js-module3@5` / `atlas-js-module3-durable@5`, sept référentiels @5 (`durableCredit: true, persisted: true`), @4 gelé (`atlas-js-module3@4` / `atlas-js-module3-durable@4`, `durableCredit: true, persisted: true`, ancienne correspondance projet conservée), @3 perssisté expérimental et @2/@1 non persistés : 35 entrées. `getAtlasJsDomPlan`/`validateAttemptRecord` valident @4 et @5 contre leur plan gelé ; `plan.item` historique expose les compétences/correspondances gelées.
- **Correction pédagogique :** dans @5, `web.js-dom-select.apply` du projet exige `cart-empty-state` + `cart-add-updates` ; un code sans effet (`const unused = 1;`) échoue donc la sélection même sur les 17 graines où `cart-empty-state` passait. Les autres compétences/mappings restent inchangés ; le crédit partiel légitime demeure sélectif par compétence.
- **Règle historique JSDOM-PASS-001 :** `getAtlasJsDomHistoricalCreditEligibility(attempt, referential, skill)` pour le projet @4 et `web.js-dom-select.apply` vérifie qu'au moins un résultat stocké `passed` a un `expectedDisplay` différent de l'affichage canonique du panier vide initial. Sinon la compétence n'est pas créditée (`historicalIneligibleSkills`/`needsReevaluation`, raison `jsdom-pass-001-reevaluation-required`), sans modifier `results`/`skills` stockés ; les compétences non affectées et les preuves @4 réellement démonstratives restent créditées. L'interface affiche qu'une nouvelle évaluation @5 est nécessaire. Les tentatives @4 et sauvegardes authentiques (`dom-v4-native-backup-v2.json`, `dom-v4-global-backup-v2.json`) se restaurent intactes et sans faux crédit ; double import idempotent.
- **Preuves :** `atlas-js-dom-skill-passport-review01.test.mjs` (règle, campagne 0–127 × 7 items, seed 0/20261220, sauvegarde native/globale @4, preuves @4 complètes/partielles), `global-backup-v2.test.mjs`, `js-dom-persistence.test.mjs`; navigateur `test_atlas_js.py` (parcours réel QuickJS seed 0 + import sauvegarde @4 + nouvelle évaluation @5), `test_global_v2.py` (sauvegarde globale @4), `test_atlas.py`/`test_sentier_v2.py`, sur Chromium/Firefox/WebKit. Formats v2 et moteurs inchangés.
