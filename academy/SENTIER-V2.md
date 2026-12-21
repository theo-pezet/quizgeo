# SENTIER V2 — Lot 1 : identité visuelle

**Mission :** SENTIER V2 INTEGRATION 01 — VISUAL FOUNDATION (2026-12-21).
**Base approuvée :** `bcea043ee58badbbc552835086c55eff9bffb31d` (ATLAS JS PERSISTENCE REVIEW 01).
**Branche :** `academy/sentier-v2` (créée depuis ce SHA exact) — PR brouillon vers `academy/atlas-js-integration`.
**Périmètre :** identité visuelle uniquement (Lot 1). Aucune nouvelle navigation, aucun nouvel écran, aucune recherche, aucune préférence système persistée, aucun changement de moteur, de référentiel, de sauvegarde, de sécurité, de Runner, de packaging, de workflow, mobile/Cloudflare/QA6/Personal Alpha.

## 1. Références gelées

- `SENTIER-V2-INTEGRATION-GATES.md` (direction technique, 21/12/2026).
- Archive révisée `skilltrail-design-V2-transmission.zip` — SHA-256 vérifiée
  `07043f0499a132c44c987a294b9ed1b2972fa09cfc70e777a796640ed718d145` (aucune
  première archive utilisée).
- `09-transmission-ingenieur.md` §5, `08-design-system.md`, `08-tokens.css`
  (copié tel quel), `06-prototype-A-V2.html` (rendu/comportements seuls ; aucun
  moteur, jeu de données fictif ou simulateur JS de la maquette repris).

## 2. Lot A — inventaire avant modification

### Styles et variables

- Une seule feuille de style applicative : `academy/academy.css` (~1 360 lignes
  avant modification, 23,7 Ko), chargée par `academy/index.html` ; aucun style
  injecté par les modules (seuls 5 attributs `style=""` de marges/tailles dans
  `academy.mjs` et les styles internes des documents d'aperçu ATLAS sandboxés).
- Anciennes variables `:root` : `--bg #f7f8fa`, `--paper #fff`, `--ink #20282b`,
  `--muted #626d72`, `--line #e1e5e7`, `--accent #246b59` (vert), `--soft
  #e9f2ee`, `--side #f0f2f3` ; thème sombre par `.dark` sur `<body>` (mêmes
  variables redéfinies). Couleurs vertes/hex codées en dur dans les boutons,
  `.nav.active`, `.session.selected`, `.dark`, `.pyconsole`, `.pyexplain`,
  `.cm-host`, champs, tables et graphiques.
- Typographie : `system-ui` 14 px ; titres 35/19/15 px, graisse 650 ; aucun
  fichier de police local.

### Composants et écrans

- Shell : `index.html`, `#nav` (`ui-kit.mjs` : `.nav`, `.navlabel`, `.listrow`,
  `.labicon`, `.status`, `.rows`), `#theme`, en-tête `.top`/`.pill`, `#warning`,
  `#recovery`, `#main`.
- Primitives : `.eyebrow`, `h1/h2/h3`, `.intro`, `.btn`/`.primary`/`.link`,
  `.panel`, `.lesson`, `.feature`, `.sessions`/`.session`, `.datum`/`.data`,
  `.explain`, `.steps`, `.notice`, `.tag`, `.field`, `.tabs`, `.tablewrap`,
  `.datatable`, `details`, `fieldset.choice`, `.chart*`, `.kpis`, `.demo*`.
- Écrans actuels : Overview/Accueil (`academy.mjs` + `lessons-ui.mjs`),
  Career path, Laboratories/Lab catalog, Reviews, Missions, Formula library,
  Skill passport (`#financeBackup`, `#importPreview`), Backup & restore
  (`#exportPanel`, `#importPanel`, `#globalLimitsNote`, `#globalV2LimitsNote`,
  `#globalImportPreview`, `#globalJournalNotice`), Finance Lab (`l-*`, leçons
  Summit, tableur `table.sheet`/`.sheetcell`/`.datatable`), Python Workspace
  (`python/ui.mjs` : `.pyws`, `.pybrief`, `.pyeditor`, `.pyresults`,
  `#pyCode`, `.pyconsole`, `.pycode`, `.pytests`, `.pyexplain`, projets et
  CodeMirror optionnel `.cm-host`), ATLAS HTML/CSS (`atlas/ui.mjs` :
  `.atlas-work`, `.atlas-code`, `.atlas-preview`, `#atlasHints`,
  `#atlasFeedback`, `#atlasPreviewWidths`), ATLAS JavaScript expérimental
  (`atlas/js-workspace.mjs` : `#atlasJsCode`, `.console`, `#atlasJsPreview`,
  `#atlasJsCurriculumRunTests`, `#atlasJsRun`), sauvegardes natives/globales.
- Sélecteurs de tests : IDs `#nav`, `#crumb`, `#main`, `#warning`, `#recovery`,
  `#theme`, `#versionBadge`, `#answers`, `#item`, `#review`, `#search`,
  `#formulaList`, `#globalPreviewBox`, `#globalImportPreview`,
  `#atlasHtml`, `#atlasCss`, `#atlasPreview`, `#atlasJsCode`,
  `#atlasJsPreview`, `#atlasJsCurriculumRunTests`, `#atlasJsRun`, etc. ; classes
  `.lesson`, `.tag`, `.item`, `.datatable`, `.sheet`, `.sheetcell`, `.pyws`,
  `.cm-host`, `.cm-editor`, `.atlas-preview-mobile`/`-desktop` (375/900 px),
  `.nav`, `.btn.primary`, `.tabs button[aria-pressed]`. Aucun de ces
  sélecteurs, IDs, routes, actions, cycles de vie ou états n'a été modifié.
- Dépendances graphiques : aucune bibliothèque graphique; unique dépendance
  front vendorisée et inchangée : CodeMirror optionnel
  (`academy/vendor/codemirror/codemirror.bundle.mjs`, 100 % local). Les aperçus
  ATLAS HTML/CSS et JS sont des `iframe sandbox=""` + `srcdoc` avec CSP
  interne inchangées.

### Risques identifiés et traitement

| Risque | Traitement |
|---|---|
| Double mécanisme `.dark` (body) / `data-theme` (html) | Tokens Sentier dans `[data-theme="dark"], .dark` ; `setTheme` met à jour les deux ; `theme-init.js` (script classique local, avant la CSS) applique la préférence existante `skilltrail.academy.prefs.theme` avant le premier rendu, format inchangé, aucune écriture. |
| Flash de l'ancienne palette au rechargement | Ancienne palette supprimée ; `theme-init.js` lit la préférence existante avant la CSS ; test navigateur avec module `academy.mjs` bloqué : la palette sombre s'applique quand même. |
| Tests de contraste immédiats après ajout de `.dark` | Aucune transition CSS sur `color`/`background-color` (les transitions se limitent au relief `transform`/`border-bottom-width` des boutons) ; contrastes vérifiés sur tokens et sur écrans calculés. |
| Couleurs de syntaxe CodeMirror | Le bundle épinglé utilise les classes générées style-mod `ͼ5`–`ͼn` (et `tok-*` pour l'autre highlighter) : mappées sur `--c-key/str/num/com/fn` dans `academy.css`, testées sur un vrai éditeur CodeMirror clair/sombre. |
| Tableaux et tests `inner_text` | Pas de `text-transform: uppercase` ajouté aux en-têtes de tableaux de données (le texte lu reste identique) ; `text-transform` conservé sur les libellés déjà en majuscules (eyebrow, navlabel, etc.). |
| Aperçus sandboxés | Aucun token Academy injecté dans `render.mjs`/`srcdoc` ; `.atlas-preview` reste blanc dans les deux thèmes ; test navigateur comparant le document apprenant avant/après thème sombre. |
| Tableur et éditeurs | Cellules de réponse `.sheetcell` en `--brand-soft` avec bordure pointillée `--brand`, en-têtes `--surface-2`, focus `--focus` ; zones scrollables conservées ; CodeMirror `--code-bg`/`--font-mono`. |
| Débordement 320 px | Audit navigateur automatisé 320/390/768/900/1280/1440 px sur les 10 écrans ; `.tag` et `.sectionhead` peuvent s'enrouler ; aucun débordement. |
| Polices externes | Six `.woff2` locaux + trois licences OFL 1.1 dans `academy/fonts/` (voir `FONTS.md`) ; CSP `default-src 'self'` respectée, aucun CDN. |
| Packaging / standalone | Aucun outil modifié ; `build-standalone.mjs` continue de fonctionner (polices locales non embarquées → repli système, thème appliqué par `academy.mjs`), test standalone vert. |

### Captures de référence avant modification

`SENTIER-V2-INTEGRATION-01-logs/captures/before/` (36 captures : 10 écrans en
1440 px + 8 écrans en 390 px, clair et sombre) et
`captures/before-capture-report.json`. Captures après :
`captures/after/` et `captures/after-capture-report.json`. Script de capture
reproductible : `SENTIER-V2-INTEGRATION-01-logs/capture.py`.

## 3. Lot B — design system Sentier V2

- **Tokens gelés copiés tels quels** dans `academy/academy.css` :
  `:root` (polices, `--space-1..7`, `--radius-s/m/l/xl/pill`, `--lift`,
  `--text-xs..2xl`, `--code-size`, `--sidebar-w`, `--topbar-h`, `--proto-h`,
  couleurs de labs, `--motion`), `:root, [data-theme="light"]` et
  `[data-theme="dark"], .dark` (couleurs claires/sombres, `--shadow`,
  `--shadow-pop`).
- **Alias de compatibilité** définis dans les deux thèmes : `--paper:
  var(--surface)`, `--muted: var(--ink-2)`, `--accent: var(--action)`, `--soft:
  var(--surface-2)`, `--side: var(--surface-2)`. Toute l'ancienne feuille et les
  modules continuent de fonctionner sans renommage.
- **Polices locales** (OFL 1.1, licences et SHA-256 dans `academy/fonts/FONTS.md`) :
  Nunito 800–900 (titres), Nunito Sans 400–800 (corps), JetBrains Mono 400–700
  (code, formules, tableau, console).
- **Composants restylés** :
  - `.btn` / `.primary` / `.link` : relief `--lift` 3 px, rayon 12 px, min 42 px
    (petit 36 px), anneau de focus `--focus` 3 px, état pressé (`translateY(2px)`
    + bord 1 px), désactivé opacité 0,5 ; action principale orange (`--action`/
    `--action-ink`), secondaire surface + bord `--line-strong`.
  - `.panel`, `.lesson`, `.rows`, `.session`, `.feature`, `.kpis > div`,
    `.pyws > section`, `.tablewrap`, `.sheetwrap` : rayon 16/20 px, ombre
    `--shadow`, surface blanche/sombre, bordures `--line`.
  - `.eyebrow`, `.brand small`, `.navlabel`, `.visual-label` : 12/11/10 px,
    majuscules, interlettrage, `--brand-ink` pour les libellés de marque.
  - `.nav` : rayon 12 px, actif `--brand-soft`/`--brand-ink`, survol
    `--surface-3` ; barre latérale `--side`/`--surface-2`, marque `.mark` en
    `--action`/`--action-ink` rayon 10 px.
  - `.top` : fond `--bg`, bord `--line`, hauteur min `--topbar-h` 58 px ; `.pill`
    en étiquette arrondie `--surface-2`.
  - Champs `.field`, `#pyCode`, `.atlas-code`, sélecteurs, zones de texte,
    boutons de fichier natifs (`::file-selector-button`) : `--surface`,
    bord `--line-strong`, rayon 8/12 px, placeholder `--ink-2`, focus
    `--focus` 3 px.
  - Étiquettes `.tag` : pilule `--brand-soft`/`--brand-ink` (enroulement autorisé
    pour les statuts longs) ; `.tabs` : contrôle segmenté `--surface-2` avec
    onglet actif `--surface` ; `.notice`, `#warning`, `#recovery`, `.explain` :
    encadrés `--surface-2`/bord `--line` et liseré `--brand`/`--warning`.
  - Tableaux `.table`, `.datatable`, `table.sheet` : en-têtes `--ink-2` 800,
    traits `--line`/`--line-strong`, conteneur arrondi `--surface` ; cellules de
    réponse `--brand-soft` + bordure pointillée `--brand` ; `.live` `--ink-2`.
  - États de résultat : `--success`/`--success-soft`, `--danger`/`--danger-soft`
    (`.pytests .pass/fail`, `.pyfail`, `.fielderror`, `.pyconsole .err`,
    `.console .err`, `.tok-invalid`).
  - Python : `#pyCode` sur `--code-bg` en JetBrains Mono 14 px/1,6,
    `.pyconsole` sur `--code-bg` avec bord `--line`, `.pycode` `--surface-2`,
    `.pyexplain` liseré `--warning`.
  - CodeMirror : conteneur `--code-bg`, gouttières `--surface-2`/`--ink-2`,
    ligne active `--surface-2`, curseur `--ink`, jetons de syntaxe
    `--c-key/str/num/com/fn` (classes générées `ͼ*` et `tok-*`), invalide
    `--danger`.
  - ATLAS : `.atlas-code` sur `--code-bg`, `.atlas-preview` bord
    `--line-strong`/rayon 12 px, fond blanc fixe (document apprenant isolé).
  - Contrôles segmentés `.tabs` et sélecteur de largeur d'aperçu ATLAS :
    l'onglet/la largeur sélectionné(e) utilise `--brand-soft`/`--brand-ink` et
    non l'orange plein, pour garder **une seule action orange par vue**.

## 4. Lot C — compatibilité des thèmes

- **Mécanisme historique conservé** : `setTheme(dark, remember)` bascule
  toujours la classe `.dark` sur `<body>` (API et tests existants inchangés) et
  ajoute `data-theme="light|dark"` sur `<html>`.
- **Tokens partagés** : `[data-theme="dark"], .dark` redéfinit exactement les
  mêmes tokens sombres que le design gelé ; un test qui ajoute seulement
  `.dark` à `<body>` obtient la palette sombre complète (y compris `--paper`,
  `--accent`, `--muted`, `--soft`, `--side`).
- **Préférence** : clé unique historique `skilltrail.academy.prefs.theme`,
  valeurs `light`/`dark`, aucune nouvelle clé, aucun nouveau format, aucune
  migration. Repli système `prefers-color-scheme` conservé quand la clé est
  absente ; `theme-init.js` lit la clé et n'écrit jamais.
- **Sans flash** : `theme-init.js` est un script classique local placé avant
  `academy.css` dans `<head>` ; il pose `data-theme` avant le premier rendu.
  Test navigateur : avec `academy.mjs` bloqué, la palette sombre/clair
  enregistrée s'applique déjà.
- **Éditeurs** : `#pyCode` / `#atlasJsCode` / `#atlasHtml` / `#atlasCss` en
  JetBrains Mono sur `--code-bg` ; CodeMirror réel vérifié dans les deux thèmes
  (couleurs de jetons, contraste ≥ 4,5:1, police et gouttières).
- **Contrastes réels** : les paires du design gelé (38/38 ≥ 4,5:1) sont
  recalculées par test unitaire ; des tests navigateur calculent le contraste
  des textes rendus de `main *` et `nav *` sur Overview, Missions, Backup,
  Finance, Python, ATLAS HTML/CSS en clair et sombre, et sur leçons/espaces de
  travail via les tests existants.
- **Aperçu apprenant** : aucun token Academy dans `render.mjs` ni dans les
  `srcdoc`; `.atlas-preview` reste blanc dans les deux thèmes ; test navigateur
  comparant couleur, fond et police du document apprenant avant/après passage
  en thème sombre.

## 5. Lot D — application aux écrans existants

Appliquée via les composants partagés et la feuille `academy.css` :

| Écran | Traitement identité |
|---|---|
| Accueil | Overview Sentier : fond crème, titres Nunito, carte programme, rythme segmenté, carte feature, tuiles laboratoires/carrière ; une seule action orange (carte programme) ; le CTA d'illustration reste secondaire. |
| Finance Lab | Chapters/lab rows en tuiles `--surface` + pastilles `--brand-soft`/`--brand-ink` ; leçons/workspace cartes arrondies, champs et boutons Sentier, onglets Light/Training/Deep work segmentés. |
| Tableur | `table.sheet` et `.sheetcell` en `--brand-soft`/pointillés `--brand`, lignes/colonnes `--surface-2`, résultats live en `--ink-2`, boutons Fill/CSV en secondaire. |
| Python Workspace | Panneaux `.pyws` cartes, `#pyCode` `--code-bg` JetBrains Mono, console `--code-bg`, statuts/tests en couleurs sémantiques, focus `--focus`. |
| ATLAS HTML/CSS | `.atlas-work`, éditeurs `--code-bg`, panneaux/étiquettes Sentier, sélecteur de largeur en état sélectionné `--brand-soft` (pas de 2e action orange), aperçu inchangé/isolé. |
| ATLAS JavaScript expérimental | Éditeur/console/panneaux Sentier ; `Run tests` (évalué) reste l'unique action orange ; `Run` (diagnostic non noté) passe en bouton secondaire (changement de classe visuelle seul, aucune logique). |
| Passeport | Panneaux et tableaux Sentier, tags en pilules, boutons secondaires ; aucun changement de politique/preuve. |
| Sauvegardes | Panneaux Export/Import/Limites Sentier, boutons primaire/secondaire, champs fichiers stylés, aucune logique modifiée. |
| Missions | Liste de missions en lignes/cartes Sentier, une action orange (`Open mission`), notice en encadré. |

**Hors périmètre strict (non fait, à arbitrer aux lots suivants) :** nouvelle
navigation Today/Learn/Missions/Passport/Library/Backup/Settings, barre
d'onglets mobile, recherche Ctrl+K, glossaire, panneau d'aide par écran, date
du dernier export, nouvelle préférence système/animations/taille de code,
refonte du tableur, refonte des espaces de travail 3 zones, refonte
fonctionnelle du passeport, contenus pédagogiques, moteurs/services.

## 6. Écarts assumés par rapport à la maquette gelée

1. **Navigation et structure** : barre latérale historique (libellés + icônes,
   repli horizontal sous 650 px) conservée ; la refonte de navigation et la
   barre mobile Sentier relèvent du Lot 2.
2. **Écrans non créés** : Today/Learn/Lesson/Reviews/Library/Backup/Settings de
   la maquette ne sont pas introduits ; les écrans existants sont restylés sur
   place avec leurs textes actuels (pas de réécriture de microcopie hors les
   deux libellés d'état inchangés).
3. **Hiérarchie Run/Check** : la fusion Run/Check et le remplacement de Run
   par Stop dans l'en-tête relèvent du Lot 3 ; seul le style orange est aligné
   (une action principale par vue).
4. **Barre du haut** : non sticky (le comportement historique est conservé pour
   ne pas gêner les tests/parcours) et sans indicateur de sauvegarde global ni
   bouton Help (Lots 2–3).
5. **Polices** : `font-display: swap` et sous-ensembles `latin`/`latin-ext`
   (pas de sous-ensemble grec/cyrillique/vietnamien) ; build mono-fichier sans
   polices embarquées (repli système).
6. **Icônes de lab** : `.labicon` générique en `--brand-soft`/`--brand-ink` au
   lieu des trois couleurs fixes `--lab-finance/python/atlas` (les couleurs de
   lab sont définies dans les tokens, prêtes pour le Lot 2/3).
7. **Composants non utilisés** : `.chip`, `.callout`, `.empty`, `.trail`,
   `.minitrail`, `.state`, `.q`, `#tip`, `.seg` comme classes séparées ne sont
   pas réintroduits ; les classes existantes équivalentes (`.tag`, `.notice`,
   `.tabs`, etc.) portent l'identité.
8. **Sélecteur de largeur d'aperçu ATLAS** : état sélectionné en
   `--brand-soft`/`--brand-ink` (et non orange plein) pour respecter la règle
   d'une seule action orange par vue.
9. **CodeMirror** : le bundle épinglé n'est pas modifié ; les classes générées
   `ͼ5`–`ͼn` sont surchargées en CSS (documenté et testé). Une future mise à
   jour du bundle nécessiterait de revérifier ce mapping.
10. **Libellés de tests** : aucun test existant modifié/affaibli ; seuls de
    nouveaux tests ont été ajoutés. `#atlasJsRun` perd sa classe `primary`
    (classe CSS uniquement) ; aucun ID/action/route modifié.

## 7. Invariants préservés

- Aucun changement des formats de sauvegarde (Finance v3, Python IndexedDB
  format 2, ATLAS v2 / JS v1, natifs v1/v2, global v1/v2, journaux), des clés de
  stockage, référentiels, évaluateurs, politiques d'attribution ou passeport
  durable ; aucun crédit JavaScript passeport.
- ATLAS reste conditionné aux gates existants (`?atlas=1` + `?atlas-js=1` sur
  loopback) ; aucune activation sur QA ni sur origine hébergée.
- États `Saving…` / `Saved on this device.` / `Not saved` / `Read-only` /
  `Storage error`, verrou deux onglets, reprise, import/fusion et journal
  inchangés ; seuls leurs styles changent.
- Distinction aide/autonomie, rétention des preuves, conservation des brouillons
  et isolation sandbox/CSP inchangées.
- Aucun changement Cloudflare, mobile, QA6, Personal Alpha, packaging,
  workflows, Runner, `prototypes/`, `src/`, `package*.json`.
- Aucun merge, tag ou déploiement ; PR #52/#53/#54 non modifiées par cette
  mission ; 0 € supplémentaire.

## 8. Validation

Voir `SENTIER-V2-INTEGRATION-01-REPORT.md` (résultats complets, logs, CI au SHA
final, captures, limites et risques résiduels). Tests permanents ajoutés :
`academy/sentier-v2.test.mjs` (tokens, alias, polices/licences, contrastes de
syntaxe, isolation aperçu) et `academy/tests/browser/test_sentier_v2.py`
(thème persistant/legacy/bootstrap précoce, polices locales, action primaire
unique, focus clavier, contrastes calculés multi-écrans, largeurs 320/390/900/
1440 px, CodeMirror réel, isolation de l'aperçu apprenant).
