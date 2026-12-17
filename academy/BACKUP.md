# Skilltrail Academy — sauvegardes et récupération

Ce document décrit les formats de sauvegarde actuels, le contrat de restauration et les limites connues. Il complète `PROJECT_STATE.md`, `QA.md` et `DECISIONS.md`.

## Formats

| Format | Portée | Version | Où le restaurer |
|---|---|---|---|
| `skilltrail.academy.backup` | Finance & Analytics uniquement (progression, tentatives, aides, notes, simulateur, préférence de thème) | 1 | Skill passport → Finance backup (advanced) |
| `skilltrail.python.backup` | Python Workspace uniquement (exercices, révisions, tentatives, aides, références d'évaluation, projets multifichiers) | 2 (v1 acceptée) | Python Workspace → Import Python work |
| `skilltrail.academy.global-backup` | Tous les domaines Academy en une enveloppe | 1 | Backup (navigation) → Restore or merge a backup |

Les anciens exports Finance et Python restent utilisables par leurs contrôles dédiés. Le format global est distinct de l'ancien format Finance.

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
- Chaque section réussie est enregistrée `done`, chaque échec `failed`. Si une section échoue, les sections déjà réussies ne sont pas annulées et les suivantes sont tentées ; le résultat est présenté comme incomplet, avec le détail par section, sans fausse confirmation globale.
- Une fermeture de page ou une interruption laisse le journal `in_progress`/`incomplete`. À la réouverture, la page Backup affiche un avis de récupération : sélectionner à nouveau le même fichier termine les sections manquantes ; les enregistrements déjà importés sont ignorés comme doublons. Le journal est supprimé lorsque toutes les sections sont `done`.
- En cas d'échec d'écriture Finance, l'état en mémoire est restauré et la sauvegarde localStorage existante reste inchangée. En cas d'échec d'écriture Python (transaction IndexedDB annulée, quota, erreur), le document IndexedDB existant reste inchangé et l'état en mémoire est restauré.
- Un onglet en lecture seule (autre onglet actif) n'affiche pas de bouton de confirmation et ne peut pas importer.
- Limite connue : si le journal lui-même ne peut plus être mis à jour ou effacé après le début de l'import, les données déjà écrites restent présentes et un avertissement est affiché ; une réimportation idempotente reste sans danger.

## Tests de référence

- `academy/global-backup.test.mjs` : format, validation, limites, aperçu, conflits, préférences, journal, échecs et reprise.
- `academy/tests/browser/test_backup.py` : restauration native Finance/Python en profils isolés (DR-002), export/import global en profil vierge, double import, conflits, fichiers invalides, écriture Python en attente, échec partiel quota/IndexedDB et reprise, onglet lecture seule, préférences.
- Fixtures synthétiques versionnées : `academy/tests/fixtures/recovery/`.
