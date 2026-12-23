# Préférences locales d'appareil et dates d'export — SENTIER V2 INTEGRATION 04

Ce document décrit les clés **additives, locales à cet appareil**, introduites par le Lot 4. Elles ne remplacent aucune préférence historique, ne modifient aucun format de sauvegarde et ne sont jamais incluses dans les sauvegardes natives Finance/Python/ATLAS ni dans les sauvegardes globales v1/v2.

## 1. Clés `localStorage`

| Clé | Valeurs | Rôle | Écrite par | Restaurée au démarrage |
|---|---|---|---|---|
| `skilltrail.academy.device.themeMode` | `"system"` (ou absente) | Choisit le mode Système explicite sans toucher à la clé historique | Settings > System ; supprimée par Light/Dark ou le bouton lune | `theme-init.js` et `academy.mjs` |
| `skilltrail.academy.device.reduceMotion` | `"reduced"` (ou absente) | Réduit transitions/animations Academy sur cet appareil | Settings > Reduce animations | `theme-init.js` (`data-motion`) et `academy.mjs` |
| `skilltrail.academy.device.codeSize` | entier `12`–`20` (ou absente) | Taille du code des éditeurs (`--code-size`) | Settings > curseur Code size ; `theme-init.js` ne fait que lire | `theme-init.js` et `academy.mjs` (défaut 14 px) |
| `skilltrail.academy.device.codeWrap` | `"on"` (ou absente) | Retour à la ligne d'affichage dans les éditeurs de code | Settings > Wrap long lines | `theme-init.js` (`data-code-wrap`) et `academy.mjs` |
| `skilltrail.academy.device.lastExport` | JSON `skilltrail.academy.device-export-dates` v1 | Dates d'initiation des téléchargements d'export par portée | `recordExportDownload(scope)` uniquement après initiation effective | Lecture à la demande (panneau sauvegarde, page Backup, Today) |

Les anciennes clés `skilltrail.academy.prefs.theme` (`light`/`dark` uniquement) et `skilltrail.academy.prefs.pyeditor` (`codemirror`) gardent exactement leur contrat et leur inclusion dans les préférences sauvegardées. La valeur `system` n'est **jamais** écrite dans `skilltrail.academy.prefs.theme` ; choisir System laisse la clé historique intacte (ou absente), et choisir Light/Dark supprime `themeMode` puis écrit la clé historique. `theme-init.js` n'écrit aucune clé : il ne fait que lire avant le premier rendu.

## 2. Métadonnées de dernier export

```json
{
  "schema": "skilltrail.academy.device-export-dates",
  "version": 1,
  "downloads": {
    "globalV2": "2026-12-22T12:00:00.000Z",
    "globalV1": "2026-12-22T12:00:00.000Z",
    "financeNative": "2026-12-22T12:00:00.000Z",
    "pythonNative": "2026-12-22T12:00:00.000Z",
    "atlasNative": "2026-12-22T12:00:00.000Z"
  }
}
```

- Les portées inconnues ou absentes sont ignorées ; une date non analysable (`invalid`) ou postérieure à maintenant + 5 minutes (`future`) est marquée `data-export-invalid` dans la page Backup, n'est jamais utilisée pour un rappel et ne produit aucune date affichée comme valide.
- Un JSON illisible, un schéma/version inattendus ou un stockage `localStorage` illisible sont signalés explicitement (`#lastBackupMetaProblem` ou résumé du panneau) ; aucune date n'est inventée.
- Une écriture impossible après un téléchargement réussi laisse le téléchargement se terminer mais affiche `#exportMetaWriteError` / « The download started, but its last-download date could not be saved on this device. » ; aucune date n'est enregistrée.
- Une date signifie uniquement **« download initiated »** : ni preuve d'écriture disque, ni emplacement, ni présence future du fichier, ni inclusion des modifications ultérieures. Les imports ne sont jamais comptés comme exports. Un export natif partiel ne réinitialise pas le rappel global de 7 jours.
- En mode normal (sans `?atlas=1`), l'export global disponible est v1 (Finance, Python, préférences, sans ATLAS) et est complet pour ce mode. En mode ATLAS actif (`?atlas=1`), un export v1 n'est jamais complet : seul `globalV2` l'est ; le rappel et la page Backup l'expliquent.
- Le rappel de 7 jours (`backupReminderInfo()`) n'apparaît que pour une sauvegarde globale complète de la portée âgée d'au moins 7 jours (ou un ancien `globalV1` en mode ATLAS actif), sur Backup (`#backupAgeReminder`) et sur Today en état `returning` (`#todayBackupReminder`).

## 3. Sauvegardes, limites et rollback

- **Aucune extension des formats :** `readPreferences()`/`applyPreferences()` et les formats natifs/globaux v1/v2 ne lisent ni n'écrivent les clés `skilltrail.academy.device.*`. Les tests vérifient que les téléchargements exportés ne contiennent ni `skilltrail.academy.device`, ni `themeMode`, `codeSize`, `reduceMotion`, `codeWrap`, `lastExport`.
- **Rollback sans perte :** supprimer les clés `skilltrail.academy.device.*` (ou utiliser les contrôles Settings pour revenir à Light/Dark, animations normales, taille 14 px, sans retour à la ligne) restaure le comportement historique ; les clés `skilltrail.academy.prefs.theme` et `skilltrail.academy.prefs.pyeditor` ne sont pas affectées. Aucune migration de données pédagogiques ni de sauvegarde n'est nécessaire.
- **Stockage indisponible :** les écritures échouent proprement sans casser la page ; Settings affiche un statut d'échec pour les réglages concernés, le thème applique le choix pour la session, et les dates d'export ne sont pas inventées.
- **Limites :** préférences propres à ce navigateur/appareil (ni synchronisées, ni incluses dans les sauvegardes) ; une taille invalide en stockage retombe sur 14 px ; le retour à la ligne est purement visuel et ne modifie jamais le code enregistré ou exporté.

## 4. Review 01 du 22 décembre 2026 — qualité des exports et import de thème

- **Métadonnées additives de portée (`quality`, `confirmed`) :** `skilltrail.academy.device.lastExport` conserve `downloads` (dernière initiation par portée) et ajoute, dans le même schéma local v1, `quality[scope] = { complete, caveats[] }` et `confirmed[scope]` (dernière initiation confirmée complète dans le périmètre annoncé de la portée). Les anciennes métadonnées sans `quality`/`confirmed` conservent et affichent leurs dates, mais leur complétude est **inconnue** : elles ne sont jamais promues en sauvegardes confirmées, ne déclenchent pas le rappel global et ne sont pas copiées dans `confirmed` lors d'un export ultérieur. Seules les véritables confirmations (`quality.complete === true` / `confirmed`) restent comptées.
- **Portée et complétude :** `complete` signifie que le fichier a été initié sans travail non confirmé exclu dans son périmètre annoncé (global v2 : Finance/Python/ATLAS/préférences ; global v1 : Finance/Python/préférences, sans ATLAS ; natifs : leur seule section). Les exports en lecture seule, stockage bloqué/illisible, brouillons Finance en mémoire ou Python/ATLAS non confirmés restent possibles pour la récupération, mais sont enregistrés `complete: false` avec les raisons (`caveats`), affichés comme « Not a confirmed complete backup of current work » ; ils ne sont jamais comptés comme sauvegarde globale complète ni utilisés pour le rappel, et un export partiel/dégradé ne réinitialise pas un `confirmed` antérieur.
- **Import thème historique :** un import de préférence historique Light/Dark écrit toujours `skilltrail.academy.prefs.theme`, mais si `skilltrail.academy.device.themeMode === "system"` il ne supprime pas ce mode local ; le rendu continue de suivre le thème système et le choix historique reste disponible pour un basculement explicite ultérieur.
