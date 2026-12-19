# Skilltrail Academy — sauvegardes et récupération

Ce document décrit les formats de sauvegarde actuels, le contrat de restauration et les limites connues. Il complète `PROJECT_STATE.md`, `QA.md` et `DECISIONS.md`.

## Formats

| Format | Portée | Version | Où le restaurer |
|---|---|---|---|
| `skilltrail.academy.backup` | Finance & Analytics uniquement (progression, tentatives, aides, notes, simulateur, préférence de thème) | 1 | Skill passport → Finance backup (advanced) |
| `skilltrail.python.backup` | Python Workspace uniquement (exercices, révisions, tentatives, aides, références d'évaluation, projets multifichiers) | 2 (v1 acceptée) | Python Workspace → Import Python work |
| `skilltrail.atlas.backup` | ATLAS Module 0 local uniquement (brouillons HTML/CSS, historique de révisions, tentatives et résultats individuels, événements d'aide, références `atlas:<activityId>@<version>`, projet) | 1 | ATLAS (accueil) → Import ATLAS work |
| `skilltrail.academy.global-backup` | Tous les domaines Academy en une enveloppe | 1 | Backup (navigation) → Restore or merge a backup |

Les anciens exports Finance et Python restent utilisables par leurs contrôles dédiés. Le format global v1 reste strictement inchangé (sections Finance, Python et préférences ; **il n'inclut pas ATLAS**) ; le format global v2 additif reste une proposition non implémentée. La sauvegarde native ATLAS est décrite dans `academy/atlas/STORAGE.md`.

### Enveloppe globale (`skilltrail.academy.global-backup`, version 1)

```json
{
  "format": "skilltrail.academy.global-backup",
  "version": 1,
  "exportedAt": "ISO date",
  "product": { "name": "Skilltrail Academy", "backupFormat": "skilltrail.academy.global-backup", "backupVersion": 1 },
  "sections": {
    "finance": { "format": "skilltrail.academy.backup", "version": 1, "exportedAt": "ISO date", "data": { "notice": "…", "raw": {}, "state": {} } },
    "python": { "format": "skilltrail.python.backup", "version": 2, "exportedAt": "ISO date", "data": { "schema": "skilltrail.python", "version": 2, "exercises": {}, "attempts": [], "help": [], "projects": {} } },
    "preferences": { "format": "skilltrail.academy.preferences", "version": 1, "exportedAt": "ISO date", "data": { "theme": "dark", "pythonEditor": "codemirror" } }
  },
  "inventory": [{ "section": "finance", "format": "…", "version": 1, "exportedAt": "…", "counts": {} }]
}
```

- Les sections contiennent les sauvegardes natives sans seconde copie des données ; l'inventaire ne contient que des métadonnées et des compteurs.
- Préférences prises en charge : `theme` (`dark`/`light`) et `pythonEditor` (`codemirror`) ; une clé absente signifie la valeur par défaut.
- **Limites explicites :** fichier global ≤ 20 000 000 octets UTF-8 ; section Finance ≤ 5 000 000 caractères ; section Python ≤ 5 000 000 caractères (limite native) ; au plus 20 clés de préférences et 100 caractères par valeur.
- La validation vérifie format, version, date, informations produit, inventaire, sections connues et complètes, versions de section, validité des sauvegardes natives et valeurs de préférences. Un format inconnu, une version incompatible, une section inconnue/manquante ou des données invalides sont refusés avant toute écriture.
- Une empreinte locale ou ce format ne prouvent pas l'authenticité d'une sauvegarde : ce n'est pas une certification.

## Export global

L'export attend la fin des écritures Python en cours (sauvegarde automatique de l'éditeur comprise), puis lit Finance, Python et les préférences. Si une section échoue ou si la taille dépasse la limite, aucun fichier global complet n'est produit et l'erreur est affichée. Le message de succès n'est affiché qu'après la préparation complète et le démarrage du téléchargement.

## Import global

1. Le fichier est lu, borné en taille, validé entièrement et comparé à l'état courant sans aucune modification.
2. Un aperçu expose par section : éléments à ajouter, déjà présents, conflits (version actuelle conservée), parties Finance illisibles non importées, session Finance et préférences. Les identifiants en conflit sont signalés.
3. Règles de fusion :
   - Finance : fusion par identifiant, doublons ignorés, conflits signalés et version courante conservée ; restauration de session additive (numéros de cas avancés, exercice ouvert restauré seulement si aucun n'est ouvert ici, exercice courant jamais remplacé).
   - Python : fusion native par identifiant (`mergeBackup`), révisions/tentatives/aides/projets ajoutés sans écrasement ; conflits signalés ; `evaluationRef` et références historiques conservés ; projets et historiques de fichiers préservés.
   - Préférences : ajout uniquement des clés absentes ; une valeur existante différente est un conflit conservé ; aucune préférence existante n'est écrasée.
4. L'import est idempotent : réimporter le même fichier n'ajoute aucun doublon et ne retire rien.

## Contrat de récupération en cas d'interruption

Finance (localStorage) et Python (IndexedDB) sont deux moteurs distincts : **aucune atomicité commune n'est garantie**. L'import applique les sections séquentiellement (`finance`, `python`, `preferences`) avec un petit journal dans `localStorage` (`skilltrail.academy.global-import.journal`), qui ne contient aucune copie des données.

- Le journal est écrit et vérifié avant toute modification. S'il ne peut pas être écrit, l'import est refusé et rien n'est modifié.
- **Identité du fichier (DR-003) :** le journal contient le SHA-256 du contenu texte du fichier de sauvegarde sélectionné (`backupSha256`). C'est uniquement un contrôle d'identité pour retrouver le même fichier lors d'une reprise ; ce n'est ni une signature ni une preuve d'authenticité.
  - À la reprise, un fichier dont l'empreinte diffère est refusé : rien n'est importé et le journal existant n'est pas remplacé. L'utilisateur peut alors soit sélectionner le même fichier, soit utiliser l'action explicite **Abandon recovery notice (imported data is kept)**.
  - Abandonner efface uniquement l'avis de récupération ; les données déjà importées sont conservées et jamais supprimées.
  - Un journal antérieur sans empreinte (ancienne version) reste lisible et affiché, mais ne peut pas correspondre automatiquement à un fichier : il exige la même action explicite d'abandon avant de démarrer une nouvelle opération. Aucun ancien journal n'est écrasé silencieusement.
- Chaque section réussie est enregistrée `done`, chaque échec `failed`. Si une section échoue, les sections déjà réussies ne sont pas annulées et les suivantes sont tentées ; le résultat est présenté comme incomplet, avec le détail par section, sans fausse confirmation globale.
- Une fermeture réelle de page ou une interruption laisse le journal `in_progress`/`incomplete` (testé par fermeture de page au milieu de la section Python, après Finance). À la réouverture, la page Backup affiche l'avis de récupération et l'empreinte abrégée : sélectionner à nouveau le même fichier termine les sections manquantes ; les enregistrements déjà importés sont ignorés comme doublons. Le journal est supprimé lorsque toutes les sections sont `done`.
- En cas d'échec d'écriture Finance, l'état en mémoire est restauré et la sauvegarde localStorage existante reste inchangée. En cas d'échec d'écriture Python (transaction IndexedDB annulée, quota, erreur), le document IndexedDB existant reste inchangé et l'état en mémoire est restauré.
- Un onglet en lecture seule (autre onglet actif) n'affiche pas de bouton de confirmation et ne peut pas importer. Il ne peut pas non plus abandonner l'avis de récupération : cette action est réservée à l'onglet actif, afin qu'un second onglet ne puisse pas effacer le journal d'un import en cours dans le premier. Le bouton est masqué et le gestionnaire refuse l'action.
- Une navigation vers une autre page pendant une opération n'interrompt ni le journal ni l'écriture : l'état partagé est conservé, la page courante est rendue sans forcer un retour, et le résultat reste affiché dans la page Backup lorsqu'on y revient. Les actions d'import/export sont bloquées tant que l'opération est en cours.
- Limite connue : si le journal lui-même ne peut plus être mis à jour ou effacé après le début de l'import, les données déjà écrites restent présentes et un avertissement est affiché ; une réimportation idempotente reste sans danger.

## Tests de référence

- `academy/global-backup.test.mjs` : format, validation, limites, aperçu, conflits, préférences, journal, échecs et reprise.
- `academy/tests/browser/test_backup.py` : restauration native Finance/Python en profils isolés (DR-002), export/import global en profil vierge, double import, conflits, fichiers invalides, écriture Python en attente, échec partiel quota/IndexedDB et reprise, onglet lecture seule, préférences, DR-003 (autre fichier refusé, abandon explicite, journal antérieur sans empreinte), fermeture réelle de page en cours d'import avec reprise du même fichier, UX-001 (libellés d'activités restaurées distincts).
- **Contrat de stockage des laboratoires (CP-013, `academy/core`) :** chaque laboratoire déclare un descripteur `backup` non destructif (section, format natif, versions, moteur) exposé par le registre ; Finance et Python conservent leurs formats/versions/moteurs actuels et le format global v1 reste inchangé. La stratégie pour un futur laboratoire et l'évolution global v2 additive proposée sont documentées dans `LABS.md` §6.
- **FORGE 6 (`academy/forge-6`) :** aucune migration ni nouveau schéma de sauvegarde. Les tentatives `py6.*` (avec `evaluationRef`), les projets 5–6 et leurs fichiers `.html` inertes utilisent le format Python v2 existant et les sauvegardes natives/globale inchangées ; `python/forge6.test.mjs` vérifie export, fusion idempotente et conservation de l'historique, et `projects.test.mjs` vérifie l'import ZIP incluant les types autorisés (`.py`, `.csv`, `.json`, `.txt`, `.html`, `.md`).
- **FORGE 7 (`academy/forge-7`) :** aucun changement de format de sauvegarde ni migration. Les tentatives `py7.*` (avec `evaluationRef`), les compétences `numpy-arrays`/`logistic-regression-from-scratch`/`honest-model-evaluation` et le projet 7 (`churn-model`) utilisent le format IndexedDB Python v2, la sauvegarde native Python v2 et la sauvegarde globale v1 existants. `python/forge7.test.mjs` vérifie qu'une tentative `py7.logistic-train` après consultation de la solution reste `with-help`, que l'export/la fusion idempotente restaure exactement la tentative, l'aide et l'historique de projet, et que la politique est recalculée à l'identique ; la correction de la carte des projets ne touche aucune preuve ni sauvegarde.
- **Clôture FORGE (`academy/forge-final-gate`) :** aucun changement de format ni migration ; l'audit final réexécute la migration QA4→QA5, les exports/restaurations natifs et globaux, le double import, les conflits, les pannes de stockage injectées, la reprise entre onglets et la conservation des preuves/projets/révisions sur profils isolés synthétiques. Voir `FORGE-FINAL-GATE-01-REPORT.md`.
- Fixtures synthétiques versionnées : `academy/tests/fixtures/recovery/`.
- **ATLAS foundation (`academy/atlas-foundation`, proposition non activée) :** le format natif proposé `skilltrail.atlas.backup` version 1 (enveloppe `skilltrail.atlas` v1 : `attempts`, `helpEvents`, `drafts`) est défini et testé en fonctions pures dans `academy/atlas/contract.mjs` (validation, export/parse, aperçu de fusion, fusion additive idempotente, conflits conservés côté courant). ATLAS n'a **aucun adaptateur `backup` actif**, ne participe pas à la sauvegarde globale v1 et son état de prototype reste en mémoire de l'onglet. Le format global v2 additif (sections v1 `finance`/`python`/`preferences` inchangées + section `atlas` + journal séquentiel généralisé) est étudié dans `ATLAS-ARCHITECTURE.md` §6 sans être implémenté ; l'activation publique d'ATLAS reste bloquée jusqu'à approbation/test du contrat de récupération.
- **ATLAS REVIEW 01 (`academy/atlas-foundation`, contrat durci non branché) :** `academy/atlas/contract.mjs` valide désormais les dates ISO 8601 réelles, la cohérence activité/version/`evaluationRef`, les résultats individuels `{ id, ok }` non vides/complets/cohérents avec `passed`, les événements d'aide (même activité/version, indice borné, date antérieure à la tentative), les doublons et orphelins. Les référentiels `atlas:<activityId>@<version>` sont **figés statiquement et append-only** (cohérence avec les contrôles/compétences courants vérifiée par test ; toute évolution exige une nouvelle version + entrée ajoutée). À l'import/fusion avec `allowUnknownReferences`, les références historiques inconnues sont conservées structurellement mais ne créditent **jamais** de compétence (`creditedSkills`). Les sauvegardes locales futures restent du JSON non signé, preuves de pratique et non certificats infalsifiables. Toujours **aucun adaptateur `backup` actif**, aucun stockage navigateur, aucun changement des formats Finance/Python/global v1 ; l'état reste en mémoire et ATLAS reste désactivé par défaut (`?atlas=1` local uniquement).
- **ATLAS PERSISTENCE 01 (`academy/atlas-foundation`, 19 décembre 2026) :** le stockage local est implémenté dans la base IndexedDB dédiée `skilltrail-atlas` (v1, `kv` : `state`/`meta`) avec le document `skilltrail.atlas` v1 (`attempts`, `helpEvents`, `drafts`, `revisions`), les limites (40 révisions/élément, 5 000 tentatives/aides, 4 M octets UTF-8 d'état, 5 M octets UTF-8 de sauvegarde indentée — précisé par PERSISTENCE REVIEW 01), les migrations futures via `migrateAtlasStateDocument` et les écritures sérialisées/transactionnelles à contrôle `rev` (quota/interruption/conflit, brouillons préservés, reprise explicite, lecture seule). La sauvegarde native `skilltrail.atlas.backup` v1 est branchée dans l'interface ATLAS (export complet, validation avant import, aperçu ajouts/doublons/conflits, fusion idempotente, conflits conservés côté courant, restauration en profil vierge, double import, refus des fichiers corrompus/incompatibles) et `ATLAS_BACKUP_ADAPTER` est déclaré dans le registre. **Le format global v1 reste strictement inchangé et n'inclut pas ATLAS ; le format global v2 n'est pas implémenté ; le passeport durable n'affiche pas de preuves ATLAS ; l'activation publique reste bloquée (`?atlas=1` local uniquement).** Détails, matrice de défaillances et tests : `academy/atlas/STORAGE.md` et `ATLAS-PERSISTENCE-01-REPORT.md`.
- **ATLAS PERSISTENCE REVIEW 01 (`academy/atlas-foundation`, 19 décembre 2026) :** correctifs AP-001 à AP-003 au-dessus de `0a62ee00…` : validation structurelle uniforme lecture/réouverture/écriture/import/export/fusion (`validateAtlasStateStructure`) conservant les références historiques inconnues sans crédit pédagogique et refusant toujours corruption/versions incompatibles ; limites d'état et de sauvegarde mesurées en octets UTF-8 réels (4 000 000 / 5 000 000, sérialisation indentée canonique incluse, fichier et texte lus contrôlés en octets) ; `flush()` signale un rejet de validation en attente, un brouillon récent rejeté n'est jamais remplacé par l'ancien brouillon enregistré ni ignoré par un export natif présenté comme complet, et une récupération texte brute distincte (`.txt`, « NOT A NATIVE BACKUP — cannot be imported ») est proposée. **Toujours aucun changement du format global v1, pas de v2, aucune preuve ATLAS dans le passeport durable, activation publique bloquée.** Détails et preuves : `ATLAS-PERSISTENCE-REVIEW-01-REPORT.md` et `academy/atlas/STORAGE.md`.
