# ATLAS — stockage local, récupération et sauvegarde native (PERSISTENCE 01, revue 01)

**Date :** 2026-12-19
**Périmètre :** ATLAS Modules 0–1 (12 activités + 2 projets), toujours activable uniquement en développement local explicite (`?atlas=1` sur loopback). Aucune activation publique, aucun stockage global, aucun changement des formats Finance/Python ni du format global v1. La revue PERSISTENCE REVIEW 01 durcit trois points : validation structurelle uniforme des références historiques (AP-001), limites mesurées en octets UTF-8 réels (AP-002), export natif honnête face aux brouillons non enregistrés avec récupération texte brute distincte (AP-003). AUCUN format `skilltrail.atlas` / `skilltrail.atlas.backup` n'est modifié par les missions ultérieures (SKILL PASSPORT 01, MODULE 01, MODULE 01 REVIEW 01). La Revue 01 de MODULE 01 ne change que l'évaluation pédagogique (contrôles de grille bornés et points de référence 375/900 harmonisés avec les aperçus), les consignes/statuts d'aperçu et les tests : les faits déjà enregistrés (tentatives, résultats individuels, aides, références, brouillons, révisions) restent conservés tels quels et les sauvegardes/historiques existants restent lisibles sans migration.

## 1. Où sont stockées les données ATLAS

ATLAS possède sa propre base **IndexedDB dédiée et namespacée** sur l'origine Academy :

- base : `skilltrail-atlas`, version de base `1` ;
- magasin : `kv` ;
- clé `state` : `{ text, rev }` — le document `skilltrail.atlas` v1 sérialisé en JSON et son numéro de révision ;
- clé `meta` : `{ schema: "skilltrail.atlas", version: 1, rev, createdAt, updatedAt }` — métadonnées de format et de révision.

Elle est totalement séparée de Finance (`localStorage`, `skilltrail.academy.finance.v3`), de Python (`IndexedDB`, `skilltrail-python`) et du Backup global v1. ATLAS n'écrit aucune clé `localStorage`. Aucun moteur Finance/Python n'est réutilisé, fusionné ou modifié ; seuls les principes de fiabilité sont repris.

Le code d'accès est dans `academy/atlas/storage.mjs` ; le contrat/validation/fusion est dans `academy/atlas/contract.mjs`.

## 2. Document `skilltrail.atlas` v1

```json
{
  "schema": "skilltrail.atlas",
  "version": 1,
  "attempts": [
    {
      "id": "atlas-attempt-…",
      "activityId": "atlas.html-document",
      "version": 1,
      "evaluationRef": "atlas:atlas.html-document@1",
      "at": "2026-12-19T10:00:00.000Z",
      "passed": true,
      "checks": [{ "id": "document-structure", "ok": true }],
      "helpEventIds": ["atlas-help-…"],
      "outcome": "with-help"
    }
  ],
  "helpEvents": [
    { "id": "atlas-help-…", "activityId": "atlas.html-document", "version": 1, "type": "hint", "index": 1, "at": "2026-12-19T09:59:50.000Z" }
  ],
  "drafts": {
    "atlas.html-document": { "html": "…", "css": "…", "updatedAt": "2026-12-19T10:00:00.000Z" }
  },
  "revisions": {
    "atlas.html-document": [
      { "id": "atlas-revision-…", "at": "2026-12-19T09:58:00.000Z", "kind": "autosave", "html": "…", "css": "…" },
      { "id": "atlas-revision-…", "at": "2026-12-19T10:00:00.000Z", "kind": "check", "html": "…", "css": "…" }
    ]
  }
}
```

- **Brouillons HTML/CSS :** `drafts[workId]` contient le brouillon courant (sauvegarde automatique après une courte temporisation de saisie et avant chaque vérification/export).
- **Historique des révisions :** `revisions[workId]` est une liste chronologique de snapshots `{ id, at, kind, html, css }`, avec `kind` parmi `autosave`, `check`, `import`, `manual`, `restore`, `start`. Une vérification crée un snapshot `check` distinct ; une importation crée un snapshot `import` ; les autosaves récents (< 120 s) se regroupent dans une même révision `autosave` pour ne pas saturer l'historique. L'historique est plafonné à **40 révisions par élément** : les plus anciennes sont retirées en premier, la plus récente est conservée. Les identifiants de révision sont uniques parmi tous les enregistrements.
- **Tentatives et résultats individuels :** `attempts` conserve chaque tentative avec `passed`, la liste complète des résultats individuels `{ id, ok }` (non vide, sans doublon, conforme au référentiel figé), `evaluationRef` cohérent (`atlas:<activityId>@<version>`), les `helpEventIds` et l'`outcome` (`independent`, `with-help`, `not-yet`) cohérent avec ces faits. Politique **`atlas@1`** : une réussite sans indice préalable est autonome ; tout indice la transforme en réussite avec aide.
- **Événements d'assistance :** `helpEvents` conserve chaque indice ouvert (activité/version connue, index 1–3, date réelle antérieure à la tentative qui le référence). Un indice déjà ouvert reste visible et compté après rechargement.
- **Références d'évaluation versionnées :** `evaluationRef` est enregistré sur chaque tentative ; les référentiels sont figés statiquement et append-only dans `contract.mjs` (toute évolution exige une nouvelle version d'activité + une entrée ajoutée). Les références historiques inconnues (activité/version et contrôles d'une version non connue de ce code) sont préservées structurellement à la lecture, à l'écriture, à l'import, à l'export et à la réouverture (`validateAtlasStateStructure`, utilisée par `openAtlasStore`, `saveDraft`/`replaceDoc`, `exportAtlasBackup`, `parseAtlasBackup`, `mergeAtlasBackup` et `creditedSkills`) mais ne créditent **jamais** de compétence. Les documents réellement corrompus (contrôles non booléens, listes vides, doublons, dates invalides, ids incohérents) et les versions de schéma incompatibles restent strictement refusés.
- **Progression et projets :** le projet `atlas.company-page` est un élément de travail ATLAS comme les activités : ses brouillons, révisions, tentatives et aides vivent dans les mêmes collections indexées par son identifiant. La progression affichée est **calculée** à partir des faits (tentatives réussies distinctes, brouillons, aides, révisions) ; aucune note de beauté ni verdict synthétique n'est stocké. `atlasProgress` reste une lecture pure.
- Les accesseurs UI (`store.getDraft`, `store.revisionsOf`, `store.doc`) ne persistent que des faits validés ; la validation complète du document est refaite avant chaque écriture et après chaque fusion.

### Limites de taille et bornes

Constantes dans `academy/atlas/limits.mjs` :

| Limite | Valeur |
|---|---:|
| HTML / CSS par brouillon ou révision | 20 000 caractères chacun |
| Nœuds HTML / attributs par balise / longueur attribut | 400 / 20 / 200 |
| Règles CSS / déclarations par règle / sélecteur / valeur | 100 / 20 / 200 / 200 |
| Jetons de classe / indices par activité | 8 / 3 |
| Brouillons (éléments de travail) | 100 |
| Révisions par élément de travail | 40 |
| Tentatives / événements d'aide | 5 000 / 5 000 |
| Taille totale du document JSON `state` | 4 000 000 octets UTF-8 |
| Taille d'une sauvegarde native (fichier JSON indenté canonique) | 5 000 000 octets UTF-8 |
| Regroupement d'autosaves | 120 s |

Les deux limites de taille sont mesurées en **octets UTF-8 réels** (`utf8ByteLength`, `TextEncoder`), jamais avec `.length` JavaScript (unités UTF-16) : un caractère accentué compte 2 octets, un CJK 3 octets, un emoji 4 octets. L'état est mesuré sur `JSON.stringify(doc)` ; la sauvegarde native est sérialisée canoniquement avec indentation (`serializeAtlasBackup`, `JSON.stringify(backup, null, 1)`) et sa taille en octets est vérifiée avant export **et** à l'import (`parseAtlasBackup` et contrôle du fichier lu), si bien que l'effet de l'indentation JSON est inclus et que tout export accepté est réimportable. Une écriture qui dépasserait une limite est refusée avec un message clair ; le brouillon précédent reste enregistré et le brouillon plus récent reste à l'écran, récupérable (aucune troncature silencieuse, aucun demi-état). L'export natif inclut toutes les données ATLAS du document enregistré (brouillons, révisions, tentatives, résultats individuels, aides, références d'évaluation).

## 3. Fiabilité des écritures

Principes repris de Finance/Python, dans un moteur ATLAS séparé :

1. **Écritures sérialisées.** Les mutations passent par une file de promesses ordonnée ; chaque transaction écrit le document complet et `meta` dans **une seule transaction IndexedDB**.
2. **Confirmation après succès effectif.** La promesse d'écriture n'est résolue qu'après `transaction.oncomplete` (état + méta validés et commités). L'interface affiche `Saving…` tant que la transaction n'est pas confirmée, puis `Saved on this device.` uniquement après succès (test navigateur avec transaction retardée).
3. **Contrôle de révision.** Chaque transaction relit `state.rev` et l'compare à la révision attendue par cette écriture. Si une autre écriture a modifié la base entre-temps, la transaction est annulée (`ConflictError`) sans rien écraser ; le message invite à recharger la page. C'est le garde-fou de concurrence même si le verrou d'onglet était contourné.
4. **Verrou d'onglet et reprise explicite.** Le shell Academy partage son verrou `navigator.locks` (`skilltrail.finance.v2`) entre Finance, Python et ATLAS : un seul onglet est écrivain. Un second onglet ATLAS s'ouvre en **Read-only** : il lit les données enregistrées, ses saisies restent à l'écran (et dans `sessionStorage`, clé `skilltrail.atlas.draft`, limitée à cet onglet) mais ne sont jamais écrites. Quand l'onglet écrivain se ferme, le bouton explicite **Resume saving here** recharge l'onglet après avoir conservé le brouillon ; au rechargement, le brouillon est enregistré comme nouvelle révision `import` (historique conservé, aucune écrasement). Un onglet qui n'a pas cliqué explicitement ne prend jamais l'écriture.
5. **Préservation des brouillons en cas d'échec.** En cas de quota, d'erreur ou d'interruption, la transaction est annulée atomiquement (aucune écriture partielle de `state` ou `meta`) ; le texte reste dans l'éditeur et le document en mémoire, le brouillon est conservé dans `sessionStorage` pour la reprise, et l'export natif reste possible depuis l'écran courant avec un avertissement explicite que certaines modifications ne sont pas enregistrées. En cas de **rejet de validation avant transaction** (texte trop long, état trop lourd), le document enregistré précédent n'est pas écrasé, `flush()` signale le rejet au lieu de prétendre avoir tout écrit, le brouillon rejeté reste le brouillon courant à l'écran (même après navigation ou rechargement via `sessionStorage`, ou en mémoire si `sessionStorage` est indisponible), et un enregistrement plus ancien qui aboutit ensuite ne remplace jamais ce brouillon plus récent. L'export natif **refuse alors de produire un fichier « complet »** qui ignorerait ce brouillon ; une **récupération texte brute distincte** (`atlas-export-recovery`, fichier `.txt` explicitement marqué « NOT A NATIVE BACKUP — cannot be imported ») permet de conserver le texte HTML/CSS non validé. Aucun message « Saved » n'est affiché.
6. **Erreurs compréhensibles.** Messages explicites pour : IndexedDB indisponible ; stockage bloqué/verrouillé ; sauvegarde illisible ou invalide (laissée intacte) ; version plus récente (laissée intacte) ; quota (`no room left` → exporter ou libérer de l'espace) ; transaction interrompue ; conflit d'onglet ; rejet de validation ou dépassement de limite UTF-8 ; erreur générique. Chaque échec est affiché comme `Storage error` ou `Read-only` avec `Not saved`.
7. **États d'interface.** `Saving…`, `Saved on this device.`, `Read-only`, `Storage error` / `Not saved` sont affichés dans `#atlasSaveStatus` (`data-save-state`) sur l'accueil et la page de travail. Les avertissements « memory only / session only » ont été remplacés par un avertissement honnête : données sauvées sur cet appareil dans IndexedDB, perte possible si les données du navigateur sont effacées, pas de synchronisation entre appareils, sauvegardes non infalsifiables. Depuis ATLAS SKILL PASSPORT 01, ATLAS est inclus dans la sauvegarde globale v2 (pas dans l'export v1 de compatibilité) et ses preuves confirmées alimentent le passeport durable lorsque ATLAS est activé.

### Matrice de défaillances

| Situation | Comportement | Preuve |
|---|---|---|
| Quota IndexedDB | Transaction annulée, `QuotaExceededError` clair, brouillon à l'écran/exportable, `state`/`meta` inchangés | `storage.test.mjs` + navigateur `test_atlas_storage_quota_failure_reports_storage_error_and_preserves_draft` |
| Transaction interrompue (`AbortError`) | Annulation, message « interrupted before confirmation », brouillon conservé, aucune écriture partielle | `storage.test.mjs` + navigateur `test_atlas_storage_interrupted_transaction_reports_not_saved_and_keeps_draft` |
| Échec générique (ex. écriture `meta`) | `state` et `meta` commités ensemble ou pas du tout ; erreur claire | `storage.test.mjs` |
| Conflit d'onglet / révision obsolète | `ConflictError`, `Read-only`, version persistée intacte, édition locale gardée à l'écran | `storage.test.mjs` + navigateur `test_atlas_two_tabs_read_only_resume_keeps_typed_draft_and_history` |
| Onglet en lecture seule | Lectures IndexedDB autorisées, aucune écriture ; reprise explicite après fermeture de l'écrivain ; brouillon restauré en révision `import` | `storage.test.mjs` + navigateur (ci-dessus) |
| Sauvegarde illisible/corrompue | Ouverture refusée sans écrasement ; repli mémoire read-only avec `Storage error`, export possible | `storage.test.mjs` + `createAtlasMemoryStore` |
| Version de document/base plus récente | Refus explicite (`newer version … left untouched`), aucune migration sauvage | `storage.test.mjs`, `contract.mjs` |
| IndexedDB indisponible | Repli mémoire read-only avec message clair ; aucune perte de l'existant | `storage.test.mjs` |
| Fichier de sauvegarde corrompu/incompatible | `Nothing imported` avant toute écriture ; état inchangé | navigateur `test_atlas_backup_conflicts_keep_current_and_bad_files_are_refused` + `storage.test.mjs` |
| Références historiques inconnues (AP-001) | Relues/écrites/importées/exportées structurellement, jamais créditées de compétence ; réouverture restée accessible en écriture | `storage.test.mjs` AP-001 + navigateur `test_atlas_historical_unknown_references_reopen_and_credit_nothing` |
| Limites UTF-8 / indentation JSON (AP-002) | État et sauvegarde mesurés en octets UTF-8 réels ; export indenté > 5 000 000 octets refusé sans téléchargement | `storage.test.mjs` AP-002 + navigateur `test_atlas_export_refuses_indented_utf8_backup_above_byte_limit` |
| Brouillon rejeté avant transaction (AP-003) | Ancien brouillon enregistré conservé, `flush()` en échec explicite, brouillon récent préservé à l'écran/sessionStorage/mémoire, export natif « complet » refusé, récupération texte brute séparée | `storage.test.mjs` AP-003 + navigateur `test_atlas_unsaved_draft_blocks_complete_export_and_offers_raw_recovery`, `..._survives_navigation_and_session_storage_failure`, `..._newer_rejected_draft_is_not_replaced_by_older_successful_save` |

### Sauvegarde native ATLAS (`skilltrail.atlas.backup`, version 1)

Enveloppe : `{ "format": "skilltrail.atlas.backup", "version": 1, "exportedAt": "ISO", "data": <document skilltrail.atlas> }`. Boutons sur l'accueil ATLAS : **Export my ATLAS work** (action `atlas-export`) et **Import ATLAS work** (`#atlasImport`). Le fichier est du JSON brut, pratique et non infalsifiable ; il ne contient pas Finance/Python/préférences. Le format global v1 (`skilltrail.academy.global-backup`, Finance + Python + préférences) reste strictement inchangé et n'inclut pas ATLAS. **ACADEMY GLOBAL BACKUP V2** implémente le format global v2 additif qui embarque cette enveloppe native comme section `atlas` via `ATLAS_BACKUP_ADAPTER` et le registre, sans fusionner les moteurs ; en mode normal ATLAS reste désactivé, la section est signalée indisponible et un import v2 contenant ATLAS est refusé avant toute écriture. L'export global v2 attend la confirmation ATLAS (brouillons en attente inclus, erreur stockage/lecture seule = refus sans fichier complet) ; l'import utilise `mergeAtlasBackup`/`preload` transactionnel état+méta, conserve les conflits côté courant, est idempotent et n'écrit pas l'état ATLAS si rien n'est nouveau. Voir `academy/BACKUP.md` et `ACADEMY-GLOBAL-BACKUP-V2-REPORT.md`.

**Import :**
1. Taille réelle du fichier et du texte lu vérifiée en octets (≤ 5 000 000 octets), JSON lu avant de vider le champ (compatibilité WebKit), `parseAtlasBackup` valide complètement format, version 1, date réelle, schéma, limites en octets UTF-8 (dont sérialisation indentée canonique), référentiels/activités (références historiques inconnues conservées structurellement), résultats individuels, événements d'aide/chronologie, révisions et doublons. Un fichier corrompu, d'un autre format, d'une autre version ou avec données invalides affiche `Nothing imported` et ne modifie rien.
2. `previewAtlasMerge` calcule sans écrire les ajouts, doublons et conflits par catégorie (tentatives, aides, brouillons, révisions), les identifiants en conflit et les révisions qui dépasseraient le plafond. L'aperçu est affiché avant confirmation ; les boutons Confirmer/Cancel sont proposés, ou un message read-only/storage error.
3. À la confirmation, `mergeAtlasBackup` applique les règles additives : les enregistrements absents par id sont ajoutés ; les doublons identiques sont ignorés ; tout conflit conserve la version **courante** (brouillon, tentative, aide, révision) et l'autre version n'écrase rien ; les listes de révisions sont triées chronologiquement et plafonnées à 40 (les plus anciennes sont retirées, `dropped` signalé). L'écriture est ensuite réalisée en une transaction `replaceDoc` ; en cas d'échec, l'état en mémoire et la base restent inchangés (`Nothing imported`).
4. Réimporter le même fichier est idempotent : l'aperçu indique 0 nouvel enregistrement et uniquement des doublons ; aucune duplication n'est créée.
5. Restauration dans un profil vierge : le fichier exporté contient brouillons, historique, tentatives/résultats individuels, aides, références d'évaluation et projet ; importé dans un nouveau contexte, il restaure l'état et la progression, puis persiste après rechargement.

## 4. Migrations futures

- **Base :** `skilltrail-atlas` version `1`. Une future évolution de structure IndexedDB devra incrémenter une constante de version dédiée et ajouter une migration explicite dans `onupgradeneeded` (création/mise à niveau des magasins sans supprimer les données existantes). Une base créée par une version plus récente n'est jamais rétrogradée ni écrasée.
- **Document :** `skilltrail.atlas` version `1`. `migrateAtlasStateDocument` est le point unique de migration : aujourd'hui seule la version 1 existe ; une version plus récente est refusée explicitement (`AtlasNewerVersionError`, données laissées intactes) et une version antérieure inconnue n'est jamais devinée. Pour une future version approuvée : ajouter un cas de migration déterministe documenté, incrémenter la version du document et celle de la sauvegarde native avec l'accord de la direction, et conserver la lecture des sauvegardes v1. Les exports proposés antérieurs sans `revisions` restent valides et importables.
- **Sauvegarde native :** format `skilltrail.atlas.backup` v1 figé pour cette mission ; une version ultérieure devra être additive/documentée et validée avant import. L'export utilise la sérialisation canonique indentée (`serializeAtlasBackup`) et mesure ses octets UTF-8 réels ; un export accepté est réimportable. Aucun format global v1 n'est modifié.
- **Pas de migration localStorage ATLAS :** le prototype précédent était uniquement en mémoire ; il n'existe aucune clé localStorage ATLAS à migrer. Le `sessionStorage` (`skilltrail.atlas.draft`) n'est qu'un brouillon de reprise temporaire par onglet, jamais une source durable.

## 5. Limites honnêtes

- Le stockage navigateur local n'est **ni permanent, ni infalsifiable, ni synchronisé** : l'utilisateur peut effacer les données du navigateur, changer d'appareil ou de profil ; les fichiers JSON peuvent être modifiés à la main. Ce sont des faits de pratique, pas un certificat.
- ATLAS reste un prototype local désactivé par défaut (`?atlas=1` sur loopback) ; aucun déploiement, aucune activation publique. Les preuves ATLAS confirmées sont intégrées au passeport durable uniquement lorsque ATLAS est activé (`?atlas=1` loopback), jamais en mode normal ; le Backup global v1 reste sans ATLAS (l'inclusion ATLAS se fait dans la sauvegarde globale v2).
- Les écritures concurrentes sont limitées par le verrou d'onglet + contrôle de révision ; une restauration manuelle de la base par un outil externe hors application n'est pas couverte.
- La reprise après fermeture de l'onglet écrivain est explicite (bouton) et conserve le brouillon saisi dans l'onglet lecture seule, mais les tentatives/aides effectuées dans cet onglet lecture seule ne sont pas conservées (avertissement du shell).
- Aucun JavaScript apprenant, aucune ressource externe, aucun changement de sandbox/CSP ; la correction des liens internes de l'aperçu résout `#fragment` explicitement vers `about:srcdoc#fragment` (sans `<base>`, interdit par `base-uri 'none'`, et sans script), ce qui rend le lien Skip to main content fonctionnel dans Chromium, Firefox et WebKit.
- Les sauvegardes globales v1 et les moteurs Finance/Python restent inchangés ; la non-régression est couverte par les suites existantes et les tests navigateur.

## 6. Tests de référence

- `academy/atlas/storage.test.mjs` : contrat des révisions/limites/migrations, aller-retour sauvegarde native, aperçu/fusion idempotente/conflits/plafond, IndexedDB simulée avec transactions sérialisées et confirmation après commit, coalescence des autosaves, conflit entre onglets, lecture seule, quota/transaction interrompue/échec atomique, données corrompues/version plus récente/refus d'écrasement, repli mémoire, `replaceDoc` atomique, `confirmedSnapshot` (dernier commit confirmé uniquement, exclusion des tentatives optimistes en échec). Fixtures 100 % synthétiques.
- `academy/atlas/skill-passport.test.mjs` : politique `atlas@1`, correspondance contrôle → compétence, portes d'intégrité, distinction absence/échec/aide/autonomie, brouillon/aperçu non probant, projet partiel créditant uniquement les compétences démontrées, rétention non revendiquée, références historiques inconnues non créditées, sauvegarde native/idempotence/conflits, snapshot confirmé.
- `academy/atlas/module01.test.mjs` : curriculum Module 1 et projet responsive, sous-ensemble CSS étendu (`@media` unique `min-width`/`max-width`, propriétés Flex/Grid), refus explicite des media queries/fonctions/raccourcis non supportés, solutions officielles/alternatives/erreurs/contournements, preview et CSP inchangés, crédit partiel du projet Module 1.
- `academy/atlas/module01-review01.test.mjs` : régressions AT-M1-001 (tracks de grille nuls `0px 0px 0px` et débordants `1000px 1000px 1000px` refusés sur le projet et les activités Grid/mobile-first, alternatives fixes qui tiennent acceptées, `safe-content` vrai, crédit Grid/mobile-first retiré des tentatives en échec) et AT-M1-002 (`ATLAS_STATIC_VIEWPORTS` `{mobile:375, desktop:900}` identique aux largeurs CSS des aperçus, `64rem` et surcharges 850/1100 px refusés à 900 px tout en restant distincts à 1280 px dans le moteur statique, breakpoints `48rem`/`50rem` valides, activités responsive cohérentes).
- `academy/tests/browser/test_atlas.py` : persistance réelle après rechargement (brouillons, historique, tentatives, aide, projet, progression, `evaluationRef`), états `Saving…`/`Saved on this device.`, export/restauration dans un contexte vierge, double import, conflits conservant la version courante, refus JSON/format/version/données invalides, quota et transaction interrompue avec brouillon conservé/export, deux onglets lecture seule + reprise explicite, liens internes réels et Skip to main content dans l'iframe sandboxée, en Chromium/Firefox/WebKit. Revue 01 : réouverture avec références historiques inconnues sans crédit, refus d'export natif au-delà des octets UTF-8/indentation, brouillon rejeté jamais remplacé ni ignoré par un export « complet », navigation immédiate, `sessionStorage` indisponible, récupération texte brute distincte et sauvegarde plus ancienne qui n'écrase pas un brouillon plus récent. ATLAS SKILL PASSPORT 01 : tableau des compétences, statuts et compteurs, projet partiel démontrant cinq compétences sur six sans créditer la sixième, historique après rechargement, preuves restaurées par sauvegarde native sans double attribution, absence de crédit lors d'une erreur de stockage, référence historique inconnue visible non créditée.
- `academy/tests/browser/test_global_v2.py` : preuves ATLAS restaurées depuis la sauvegarde globale v2 puis doubles imports idempotents sans double attribution ; libellés Backup distinguant explicitement limites historiques v1 et limites strictes v2.
- Non-régression : suite Node complète Academy, suite navigateur Chromium complète, ciblage Firefox/WebKit Finance/Python/isolation, Backup global v1, standalone.

## 7. ATLAS SKILL PASSPORT 01 — preuves confirmées et passeport durable (2026-12-19)

- **Politique d'évaluation formalisée :** `ATLAS_EVIDENCE_POLICY` (`atlas@1`) ajoute la règle de crédit par contrôle et la règle d'exécution ; chaque référentiel figé `atlas:<activityId>@<version>` expose `skillChecks` (une liste figée de contrôles par compétence). Les portes `document-structure`, `css-contradictions` et `safe-content` sont obligatoires pour tout crédit. Un projet partiellement réussi ne crédite que les compétences dont tous les contrôles mappés et les portes ont réussi, jamais automatiquement les six ; une porte en échec ne crédite rien. Les statuts sont `none` (`Not practised yet`), `not-yet` (`Not yet complete`), `with-help` (`Solved with guidance`) et `independent` (`Solved on your own`), avec compteurs séparés `independent`, `withHelp`, `notYet`, `attempts`.
- **Limites pédagogiques explicites :** un brouillon, un aperçu ou une simple exécution n'est jamais une preuve ; une aide ouverte avant la vérification marque `with-help` ; les références historiques inconnues sont conservées et listées comme non reconnues/non créditées ; la rétention n'est pas évaluée (`retentionClaim: false`, `retention.assessed: false`) car Modules 0 et 1 ne proposent pas encore assez d'activités distinctes espacées. Le stockage et les formats `skilltrail.atlas` v1 / `skilltrail.atlas.backup` v1 restent inchangés ; les sept référentiels Module 1 `@1` sont ajoutés en append-only.
- **Snapshot confirmé :** `storage.mjs` expose `confirmedSnapshot()`. `currentDoc` reste le document optimiste de l'éditeur ; `confirmedDoc` n'avance qu'après la confirmation d'une transaction IndexedDB (`writeTransaction`/`oncomplete` ou `replaceDoc` réussi) et n'inclut jamais une tentative optimiste dont l'écriture a échoué. En repli mémoire, le snapshot confirmé reste vide. Le passeport durable (`academy/atlas/ui.mjs`, `atlasEvidence`) lit toujours ce snapshot confirmé ; en cas d'erreur de stockage il affiche `#atlasPassportStorageNotice` et ne crédite rien des changements non confirmés. S'il est visible lorsqu'une écriture se termine ou échoue, le passeport est rafraîchi.
- **Interface durable :** quand ATLAS est activé (`?atlas=1` loopback), la section `#atlasPassport` du Skill passport affiche les douze compétences des Modules 0–1, le meilleur niveau de preuve, les compteurs autonome / avec aide / non encore complet, la mention « Retention not assessed yet », les résultats réels des projets professionnels (`atlas.company-page` et `atlas.storefront-collection` : date, projet, résultat, contrôles réussis / total, compétences démontrées et non encore démontrées), l'historique des tentatives avec `evaluationRef` et un bouton vers le module. En mode normal, aucune section ni interface ATLAS n'est exposée. Les textes ATLAS indiquent l'inclusion dans la sauvegarde globale v2 et l'exclusion de l'export v1 de compatibilité. Depuis MODULE 01 LOT A, un rejet de validation de stockage (`lastWriteError`/`pendingRejection`, même avec `store.error()` null) affiche `#atlasPassportStorageNotice` « write refused by storage validation » et ne crédite rien ; un onglet lecture seule affiche `#atlasPassportReadOnlyNotice` tout en montrant uniquement les preuves confirmées.
- **Sauvegardes :** aucun format n'est changé. Une sauvegarde native ATLAS ou globale v2 restaure les faits et calcule les mêmes preuves ; un double import n'ajoute aucun crédit ; un conflit conserve la version courante et n'ajoute pas le crédit entrant en conflit. La page Backup distingue les limites historiques v1 (5 000 000 caractères JavaScript Finance/Python, 20 000 000 octets UTF-8 globaux) des limites v2 (5 000 000 octets UTF-8 stricts Finance/Python/ATLAS, fichier final indenté 20 000 000 octets, refus explicite sans troncature). Voir `ATLAS-SKILL-PASSPORT-01-REPORT.md`.
