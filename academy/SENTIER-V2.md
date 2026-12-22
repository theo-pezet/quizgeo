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
---

## 9. Lot 2 — navigation et structure (SENTIER V2 INTEGRATION 02)

**Base approuvée :** `4edcc641243d59113cf4d94372792f3c44d6a14b` (Lot 1 accepté).
**Branche :** `academy/sentier-v2`, PR brouillon #55 vers `academy/atlas-js-integration`.
**Périmètre :** structure et navigation Sentier V2 uniquement (pas de refonte des
éditeurs/workspaces, pas de recherche globale, pas de date d'export, pas de
nouvelle préférence persistée, aucun changement de moteurs, référentiels,
Runners, stockages, sauvegardes, sécurité, contenus pédagogiques, packaging,
workflows, mobile natif, Cloudflare, QA6 ou Personal Alpha).

### 9.1 Navigation (matrice complète : `SENTIER-V2-INTEGRATION-02-logs/navigation-matrix.md`)

- **Sidebar desktop (> 1100 px) :** Today · Learn · Missions · Passport (principal) ; Library · Backup · Settings (secondaire, en bas). Reviews n'est plus dans la barre principale et reste accessible depuis **Today**, **Learn** et **More** (mobile).
- **Rail d'icônes (768–1100 px) :** sidebar 76 px, libellés masqués visuellement mais `aria-label` complets sur chaque bouton.
- **Mobile (≤ 767 px) :** sidebar masquée, barre d'onglets fixe en bas **Today · Learn · Missions · Passport · More** (48 px de haut, icône + mot, `aria-current="page"`). **More** est un écran listant Reviews, Library, Backup, Settings ; l'onglet More reste actif sur ces quatre écrans. Logo mobile et logo sidebar portent l'alias `home` vers Today.
- **Alias conservés :** les boutons visibles gardent les actions historiques `home` (logos), `lab` (Learn), `mission`, `skill`, `book`, `backup` ; les routes/actions `today`, `learn`, `missions`, `passport`, `library`, `settings`, `more` sont acceptées comme alias de navigation ; `route` reste présent sur Today/Learn (« Your path ») et mène à Learn `#path`. `go()` normalise aussi `home→today`, `skill→passport`, `book→library`, `mission→missions`, `route/lab→learn`.
- **Pages et actions inchangées :** `finance`, `workspace`, `review`, `review-item:*`, `chapter:*`, `lesson:*`, `python`, `python:*`, `atlas`, `atlas:*`, `backup` ; actions `l-*`, `py-*`, `atlas-*`, `global-*`, `import-*`, `export`, `start`, `session-*`, `mode-*`, `professional`, `theme`, etc. `lab-<n>` ouvre toujours la page d'accueil du laboratoire correspondant ; cliquer un laboratoire planifié affiche `#labNote` sans navigation ni activation.
- **ATLAS :** conditionné aux gates existants (`?atlas=1`, éventuellement `?atlas-js=1`, loopback uniquement). En mode normal, aucune entrée, aucun onglet, aucune route et aucune action ATLAS ; « Web Development » reste dans les laboratoires planifiés.

### 9.2 Today — deux états réels

- **Sources réelles lues sans écriture :** Finance (localStorage, synchrone), Python (IndexedDB via `pythonUI.dataSnapshot()` + brouillon d'onglet `sessionStorage`), ATLAS (IndexedDB via `atlasUI.todaySummary()` sur le snapshot confirmé). Les drapeaux `pythonLoaded/atlasLoaded` distinguent « pas encore lu », « lu et vide » et « erreur de lecture » : `#today[data-today-state]` vaut `first`, `returning`, `loading` ou `attention` ; `data-today-loaded` indique la fin des lectures. Un stockage en échec ou illisible n'est jamais présenté comme un premier passage.
- **Première visite (`first`) :** accueil « Practise real work, one step at a time. », carte « Start here » (action `l-lesson-math.ratios`, unique action orange), « How Academy works » (3 étapes), note honnête sur l'absence de synchronisation mobile, accès Reviews / Your path / Browse labs, sélecteur des trois rythmes pédagogiques et carte d'entraînement CAC existante (`start`).
- **Retour (`returning`) :** carte « Continue: … » construite depuis le candidat réel, tuiles Reviews (nombre réel de révisions dues), Mission (titre et statut réels de la première mission Finance) et Passport (lien sans chiffre inventé). Aucune statistique fictive, aucune recommandation présentée comme personnalisée, aucune date de dernier export ni rappel à sept jours (Lot 4).
- **Priorité de reprise déterministe :** rang 0 = travail ouvert (pending/brouillon Finance, brouillon Python, projet Python, brouillon d'onglet Python, brouillon ATLAS HTML/CSS ou JavaScript Module 2) ; rang 1 = dernier essai vérifié ou note de recommandation (date `at` réelle) ; rang 2 = dernière leçon Finance ouverte sans horodatage (`prefs.last.lessonId`). À rang égal : date réelle la plus récente, puis ordre fixe Finance → Python → ATLAS, puis clé stable. Chaque bouton Resume ouvre l'activité réellement identifiée : `mode-train/pro`, `l-item-*`, `l-lesson-*`, `py-open-*`, `py-pjopen-*`, `atlas-open-*`, `atlas-js-open-activity:<id>` (nouvelle action UI qui sélectionne l'activité Module 2 et restaure son code sans exécuter ni créditer). Les données ne sont jamais modifiées par la lecture. Un rafraîchissement asynchrone ne remplace jamais les nœuds de navigation identiques (sidebar, tabbar) et diffère son rendu tant qu'un clic est en cours, afin qu'un clic de navigation effectué pendant le chargement des données ne soit pas perdu.

### 9.3 Learn, Missions, Passport, Library, Settings, More

- **Learn** fusionne Career path et Laboratories : en-tête « Your labs » avec « Your goal : Marketing director with web and AI skills », boutons Reviews et Your path, onglets `.labtabs` (Finance & Analytics, Python Workspace, ATLAS + chip Experimental si activé, Coming later) avec navigation clavier fléchée, panneaux `.labpanel` (sentiers `ol.trail` avec chapitres réels Finance, 9 modules Python réels avec essais/réussites réels, modules/activités ATLAS réels avec essais confirmés, laboratoires planifiés séparés en cartes pointillées sans action). La liste historique « Laboratories » (`lab-0..n`) est conservée en bas de Learn, ainsi que la section « Your path » (`#path`) qui reprend les quatre étapes du Career path.
- **Missions** conserve intégralement les lignes de missions Finance (`l-lesson-mission.*`), leurs statuts réels et la carte « Should we scale paid acquisition? » (`Open mission`, unique action orange) ; la mention des missions futures reste planifiée.
- **Passport** est inchangé : seules les politiques réelles produisent les preuves et compétences ; la section ATLAS HTML/CSS reste affichée lorsque ATLAS est activé ; JavaScript n'est jamais crédité ; aucun référentiel n'a été modifié.
- **Library** conserve toutes les formules existantes (recherche `#search`, `#formulaList`, détails/leçons) dans l'onglet Formulas et ajoute l'onglet statique **Academy words** (`ACADEMY_WORDS`, 18 termes : Lab, Your path, Mission, Review, Passport, Light, Training, Deep work, On your own, With help, Practice history, Evidence, Know · Do · Explain, Foundations, Version, Experimental lab, Check my answer, Saved on this device). Aucune recherche globale.
- **Settings** n'expose que les préférences réellement fonctionnelles existantes : thème Light/Dark (clé `skilltrail.academy.prefs.theme`, même contrat light/dark, pas de valeur « system » persistée) et case CodeMirror (clé `skilltrail.academy.prefs.pyeditor`, partagée avec la page Projects), plus un tableau statique des raccourcis clavier réels. Aucune préférence animations/taille du code/retour à la ligne inventée.
- **More** (mobile) : cartes Reviews (compte réel dû), Library, Backup, Settings.
- **Accessibilité :** lien « Skip to content » hors écran visible au focus, `main` focusable, anneau `--focus` 3 px, onglets avec `role="tab"`, `aria-selected`, flèches/Home/End, Échap ferme les `<details>` ouverts de `main` et rend le focus à leur `summary` sans intercepter les éditeurs, libellés accessibles sur les boutons icônes, contrastes AA sur Today, Learn, Missions, Library, Backup, Settings, Finance, Python et ATLAS (clair/sombre), 200 % de zoom émulé par viewport CSS divisé par deux (720×450 et 384×400) sans débordement.

### 9.4 Écarts et fonctionnalités différées (Lot 2)

- Pas de refonte 3 zones / panneaux à onglets des espaces de travail, pas de fusion Run/Check, pas de bande de résultat « Next exercise » : Lot 3.
- Pas de recherche globale Ctrl+K, pas de date de dernier export, pas de nouvelles préférences persistées (animations, taille du code, retour à la ligne) : Lot 4.
- Pas de nouveau panneau d'aide par écran ni de glossaire interactif « ? » dans les écrans existants ; le glossaire statique est dans Library. Les libellés historiques des écrans (Overview du passport, Backup & restore, etc.) restent inchangés pour ne pas casser les parcours/tests ; la navigation porte les noms Sentier.
- La barre du haut reste non sticky et sans indicateur global de sauvegarde (pas de faux contrôle) ; le bouton lune existant (`#theme`) garde son rôle et la page Settings expose les deux choix.
- Le rendu mobile utilise le viewport réduit mais pas les appareils physiques ; WebKit Playwright n'est pas Safari. Le lien d'évitement est un lien standard : dans WebKit, l'ordre Tab par défaut de la plateforme saute les liens (test dédié par focus direct), comportement navigateur documenté.
---

## 10. Review 01 — correctifs de recette indépendante (SENTIER V2 INTEGRATION 02 REVIEW 01)

**Base :** `e923ead1167f244ef9e7410810b86b6585d9e93d` (Lot 2 accepté sous réserve des cinq anomalies). **Branche :** `academy/sentier-v2`, PR brouillon #55. **Périmètre :** correction exclusive des anomalies SNT-NAV-001 à SNT-NAV-005, sans reconstruction de navigation ni changement de direction artistique, de moteur, de référentiel, de format de sauvegarde, de sécurité, de Runner, de gate d'activation, de packaging ou de workflow.

### 10.1 SNT-NAV-001 — reprise JavaScript indisponible

- `js-workspace.mjs` expose `whenConfigSettled()` et `availability()` (gate `?atlas=1&atlas-js=1` + état réel de la configuration Runner chargeable). `atlasUI.todaySummary()` attend la configuration (borne 3 s) et publie `jsRequested`, `jsAvailable`, `jsStatus`, `jsReason`, `jsHasData`.
- `atlasCandidates()` ne produit plus aucun candidat JavaScript (brouillon ou essai) si `jsAvailable !== true`. En mode normal, ATLAS seul (`?atlas=1`), ou `?atlas-js=1` avec Runner indisponible (HTTP/config invalide/origine absente), Today n'affiche aucun bouton `atlas-js-open-activity:*`.
- Les données JavaScript conservées restent intactes dans IndexedDB et dans les sauvegardes natives/globales v2 (aucune migration, aucun contournement de gate). Un encart `#todayJsUnavailable` explique honnêtement qu'un travail JavaScript est conservé mais que l'espace est indisponible, avec la raison réelle et l'indication `?atlas=1&atlas-js=1` lorsque JavaScript n'a pas été demandé. Le crédit durable reste nul pour JavaScript.

### 10.2 SNT-NAV-002 et SNT-NAV-003 — notes de missions et simulateur

- `resolveFinanceNote()` résout `caseId` : `${mission.id}@1` → recommandation de la mission réelle, `${mission.id}@1#self-assessment` → autoévaluation de la mission réelle ; titre = titre de la mission, action `l-item-${mission.id}|recommend` (écran de revue de cette mission). Les notes de missions ne sont plus redirigées vers le CAC. Les notes CAC (`finance-v1-*`, `finance-v2-*`, y compris recommandations legacy v1 sans date `at: null`) restent sur `mode-pro` ; une note inconnue reste générique (`Saved note`, `l-overview`) sans fausse identité.
- Les parties `games` sont lues sans les modifier : partie en cours (`!closedAt`, moins de 3 mois) = rang 0, action `l-item-mission.quarter|quarter`, détail « month N of 3 » ; partie jouée avec débrief restant à faire (`!closedAt`, 3 mois) = rang 0, détail débrief ; partie clôturée = rang 1 « review available ». L'action ouvre l'écran `quarter(m)` réel (bon mois/débrief) sans appeler `startGame` ni créer de nouvelle partie.
- Simulateur d'une version historique non prise en charge (`simOf(game) === null`) : candidat de consultation rang 1, CTA « View saved quarter → » (jamais « Resume »), détail indiquant la version et l'impossibilité de rejouer ; l'ouverture affiche « A quarter from another version » en lecture seule et laisse la partie et `localStorage` strictement inchangés.

### 10.3 SNT-NAV-004 — priorité des vrais brouillons

- Un brouillon courant modifié **après** son dernier essai/check n'est plus présenté comme validé par cet ancien résultat : Python compare la révision la plus récente (`exercises[id].revisions[].at`) à la dernière tentative (`attempts[].at`) ; ATLAS HTML/CSS compare `drafts[id].updatedAt` à `attempts[].at` ; ATLAS JavaScript compare `javascript.drafts[id].updatedAt` à `javascript.attempts[].at`.
- Si le brouillon est plus récent que le contrôle, il passe rang 0 (travail ouvert), détail « edited since the last test run/check, not tested/checked yet » sans reprendre l'ancien résultat comme validation du code courant. S'il est antérieur ou égal au dernier contrôle, il reste rang 1 avec le résultat réel. Sans horodatage de révision exploitable, aucun ancien résultat n'est supposé valider le brouillon.
- La priorité documentée devient : rang 0 = travail ouvert (pending/brouillon modifié depuis le dernier contrôle inclus, projet, brouillon d'onglet non enregistré, partie en cours/débrief) ; rang 1 = dernier contrôle/note/partie clôturée dont le texte courant n'a pas été modifié depuis ; rang 2 = dernière leçon Finance ouverte sans date. Même départage : date réelle récente, puis Finance → Python → ATLAS, puis clé stable ; aucune date inventée.

### 10.4 SNT-NAV-005 — erreurs partielles, illisibles et brouillons non confirmés

- `todayStateInfo()` retourne en plus `financeError`, `pythonError`, `atlasError`, `unreadable`, `issues` (liste par section : Finance & Analytics, Python Workspace, ATLAS ; `loading` ou `error`) et `unconfirmed`. `errors` reste vrai dès qu'une source est en erreur ; l'état `returning` est conservé lorsqu'une progression réelle est lisible, mais ne masque plus l'erreur d'une autre source.
- `todayPage()` affiche `#todayIssues` (avec `#todayAttention`) pour toute erreur quelle que soit la progression accessible, et les Tuiles de synthèse sont masquées en présence d'erreurs pour ne pas afficher « Nothing due yet »/« Not started » à partir d'un stockage non lu. Une carte de récupération remplace la carte de démarrage si aucune reprise n'est possible ; l'état `loading` affiche une carte d'attente (jamais « Start here »). Les données illisibles Finance, Python et ATLAS restent intactes.
- Python dispose d'un résumé lecture seule `todaySummary()` exposant `data`, `readOnly`, `problem`, `error` et `storageNotice` (stockage illisible, erreur de persistance ou repli localStorage après échec d'ouverture IndexedDB) ; Today ne traite plus un stockage Python non chargé/illisible comme vide.
- Les brouillons non confirmés sont exposés : `#todayUnconfirmed` liste le brouillon Python d'onglet (`sessionStorage`, exercice/projet) et les brouillons ATLAS HTML/CSS/JavaScript non confirmés (`unsavedHtmlDrafts`/`unsavedJsDrafts`, session/onglet) sans les déclarer enregistrés ; ils restent dans leur stockage d'onglet et comptent comme données réelles (état `returning`, jamais `first`). Aucune donnée n'est supprimée ni écrasée.
- Les contrôles du correctif Firefox `pointerdown`/`click` (nœuds inchangés non remplacés, rendu différé pendant un clic) sont conservés ; `test_sentier_v2.py` (15 tests) reste vert.
---

## 11. Lot 3 — espaces de travail, honnêteté des résultats et accessibilité (SENTIER V2 INTEGRATION 03)

**Base :** `02461c659aa6b55b583819c619556fac55d5cb71` (Review 01), préambule SNT-NAV-006 dans le commit distinct `957abaefe5960a01dc4af7bf2597e1c393582c43`. **Branche :** `academy/sentier-v2`, PR brouillon #55. **Périmètre :** intégration visuelle/ergonomique des espaces de travail Python, Finance/tableur, ATLAS HTML/CSS et JavaScript, sans changement de moteur, référentiel, politique d'attribution, format/clé de stockage, sauvegarde, Runner, gate, packaging ou workflow.

### 11.1 SNT-NAV-006 — choix Today = partie réellement ouverte

`financeCandidates()` sélectionne désormais pour chaque mission simulateur la partie que `quarter(m)` ouvre réellement selon la politique existante `openGame(state, mission)` (dernière partie ouverte dans l'ordre du stockage, sinon dernière partie). La partie récente mois 2 n'est plus annoncée si la partie importée plus ancienne au mois 1 est celle que l'action ouvre. Aucune partie supprimée, aucun changement de `games.mjs`/`mergeGames`; `data-game-id` expose l'identifiant réel de la partie dans Today et l'écran quarter. Test permanent `test_review_snt_nav_006_today_matches_opened_simulator_game_after_merge` (échec avant, vert après sur Chromium/Firefox/WebKit).

### 11.2 Python Workspace

- Disposition Sentier `.ws.pyws` : en-tête `.ws-head` (titre, position n/N, actions), panneaux à onglets `ws-panes` (Task/Code/Console) ≤ 900 px, consignes/indices à gauche, éditeur au centre, résultats/checks à droite-bas ; responsive 320/375/390/768/900/1440, basses fenêtres et zoom 200 % émulé.
- Actions réelles dans `.ws-acts` : **Run** libre (`py-run-<id>`, secondaire), **Stop** (`py-stop`, danger) qui remplace Run dans le même emplacement pendant une opération interruptible (y compris mobile et check), **Check my answer** (`py-test-<id>`, primaire). Ctrl/⌘+Entrée lance ou arrête. Pendant l'attente du Runner, Stop annule l'opération demandée.
- Run libre : exécution réelle, `#pyConsole` réel, bande `#pyResult[data-result="neutral"]` « Run finished — not evaluated… nothing added to your practice history », aucune tentative. Check : tests réels du Runner, tentative réelle seulement si le stockage est accessible, bande pass/partial/failed selon le résultat et le statut d'aide réel (autonome / avec aide / solution consultée). Timeout, erreur, stop, opération non évaluée, sauvegarde en cours/confirmée/échouée/lecture seule et brouillon modifié après check sont distingués ; toute édition post-check invalide immédiatement l'ancien résultat (`stale`) et un résultat arrivant après édition est ignoré. Un check en lecture seule ou dont l'écriture échoue affiche « attempt was not saved » et ne présente pas de preuve confirmée.
- Projets multi-fichiers, CodeMirror, historique, fichiers supprimés/restaurés, ZIP/import, indices, solution, reset, tests et sauvegardes conservés ; `#pySaved[data-state]` reflète saving/saved/notsaved/readonly. `#pyResult` neutre pour les runs/tests de projet (jamais une note).

### 11.3 Finance et tableur

- Tableur réel inchangé (`gradeSheet`, `formula.mjs`, référentiels) mais cellules réponses orange avec placeholder « Type here », cellules de données cliquables (`button.sheetref`, action `l-ref-<cellule>`) insérant la référence au curseur (cellule vide → `=B2`, après `=` → `B2`), encadré de règle « Formules uniquement » et note sur les variantes cachées, sans révéler les valeurs attendues avant soumission.
- Les règles du moteur réel restent seules juges : nombre tapé refusé comme formule, formule uniquement numérique refusée, solution codée en dur refusée par les variantes, **constantes mathématiques légitimes autorisées** lorsqu'une formule référence les cellules d'entrée (ex. `=(B2-C2)*100/B2` accepté). Aucune règle simplifiée de la maquette interdisant tous les nombres n'a été reprise.
- Clavier (flèches, Entrée, Tab), `$` absolus, Fill down/right (Ctrl+D/R), CSV valeurs/formules, missions, recommandations, grille/modèle, simulateur Run a quarter et aides conservés ; défilement horizontal interne `.sheetwrap`, aucun débordement global.

### 11.4 ATLAS HTML/CSS et JavaScript

- HTML/CSS : `.ws.atlas-ws` avec en-tête, bandeau expérimental pleine largeur, brief/concept/tâches/indices à gauche, éditeur + aperçu réel 375/900 côte à côte, résultats individuels par check et preuves/passeport réels, `#atlasFeedbackPanel[data-outcome]` (independent/with-help/not-yet/partial/stale/none), `#atlasStaleResult` après édition, états de sauvegarde/erreur existants. Gate `?atlas=1` loopback, sandbox `sandbox=""`, CSP et correcteur inchangés.
- JavaScript : `.js-workspace` avec en-tête et bandeau expérimental, Module 2 et pilotes diagnostiques toujours distincts, Run libre / Run tests (pilote et Module 2) / Stop, timeout, résultats individuels, persistance et reprise existantes ; gates `?atlas=1&atlas-js=1` et configuration Runner inchangées, aucun crédit durable JavaScript, QuickJS/sous-ensemble/correcteur non modifiés.

### 11.5 Résultats honnêtes et accessibilité

- Messages dérivés de l'état réel : réussite autonome/avec aide/solution consultée, partielle, échec, non évalué, brouillon modifié, sauvegarde en cours/confirmée/échec, lecture seule ; jamais de tentative non enregistrée présentée comme preuve confirmée ni d'ancien résultat comme validation d'un code modifié. Les règles d'assistance restent propres à chaque lab.
- Accessibilité : contrastes AA clair/sombre sur les nouveaux composants, focus visible, labels, rôles/statuts et annonces dynamiques (`role="status"`, `aria-live`, `aria-selected`), Stop accessible sur mobile, tableurs/éditeurs/aperçus à défilement interne maîtrisé, onglets clavier, aucun débordement global à 320/375/390/768/900/1100/1440, fenêtres basses et zoom 200 % émulé. Lecteur d'écran réel non testé (CP-006, non revendiqué).
- Écarts avec la maquette gelée et reports Lot 4 (recherche globale, date d'export, nouveaux réglages, refonte globale Backup/Passport/Leçon Light, menus Help/Tools) : `SENTIER-V2-INTEGRATION-03-logs/mockup-gap-inventory.md` ; matrice des états réellement testés : `SENTIER-V2-INTEGRATION-03-logs/functional-state-matrix.md`.
---

## 12. Review 01 du Lot 3 — correctifs SNT-WS-001 à SNT-WS-005

**Base :** `6dee55b815fd36074848bc7ea96293db3ac82a70` (Lot 3), branche `academy/sentier-v2`, PR brouillon #55. **Périmètre :** cinq anomalies de recette indépendante sur les espaces de travail, sans changement des moteurs, référentiels, politiques d'attribution, formats de stockage et sauvegardes, Runners, protocole/isolation, CSP, sandbox, gates, packaging, workflows, Cloudflare, QA6, Personal Alpha ou application mobile ; aucun nouveau contenu ni dépendance.

- **SNT-WS-001 — assistance de la tentative Python courante :** `python/ui.mjs` ne déduit plus le niveau d'assistance par expression régulière sur `status()` (qui décrit la première réussite historique). `applicableHelpForAttempt()` applique la politique réelle `PY_POLICY` (`python@2`) aux événements d'aide et aux révisions `reset` de l'exercice pour l'instant de la tentative : un indice n'expire qu'après un reset postérieur ET `helpWindowDays` (7 jours), une solution consultée n'expire jamais (`solutionExpires: false`). `attemptOutcome()` fournit le niveau/libellé de la tentative courante à `showTests()` et à `answer()`. Les preuves autonomes antérieures restent intactes (aucune réécriture des tentatives, aides ou révisions), les références gelées `py0.ctr@1`, etc. et le format de preuve sont inchangés. Tests permanents : réussite sans aide puis solution consultée puis réussite (bande « Passed after seeing the solution », preuve indépendante antérieure préservée) ; indice expiré après reset légitime (>= 7 jours) puis réussite autonome ; indice récent après reset (< 7 jours) toujours « Passed with help » ; solution ancienne après reset toujours « Passed after seeing the solution ».
- **SNT-WS-002 — résultats obsolètes :**
  - **Reset :** `resetyes` annule l'autosave en attente, enregistre le code courant puis la révision `reset`, incrémente `editRevision`, remet l'état à `idle` hors opération et `rerender(..., codeFromStore=true)` ne réintroduit plus `#pyResult`, `#pyTests`, `#pyConsole`, `#pyExplain` ni `#pyFigures` de l'ancien code ; `#pyTests` indique « Starting code restored… » et l'ancien résultat n'est jamais présenté comme applicable au starter ; l'historique reste conservé.
  - **Identité d'opération :** `execute()` et `runProject()` capturent ensemble au lancement le code, la révision (`editRevision`), l'activité (exercice ou projet + fichier) et une empreinte du projet (`entry` + têtes de révisions des fichiers). Cette identité est vérifiée après le démarrage du Runner, après `loadDataFiles()`, après `client.run()` et après la confirmation de stockage (`backing.flush()`) ; toute divergence (édition, changement d'activité/projet/fichier, restauration d'ancienne révision) produit une bande `stale` « Result discarded » sur la même activité (ou aucune écriture sur la nouvelle activité) sans tentative ni validation du texte courant. `editRevision` est incrémenté sur reset, revue démarrée sur un autre code, changement de fichier et mutations de projet (ajout/suppression/restauration/entrée/ ancienne révision). Les résultats tardifs d'une opération remplacée sont ignorés par jeton d'opération.
- **SNT-WS-003 — Stop pendant la préparation :** `clientRunActive` distingue la préparation (`loadDataFiles`, avant `client.run()`) de l'exécution Runner. Un Stop pendant la préparation annule immédiatement l'opération (`Stopped by you — not evaluated`), libère l'UI, incrémente le compteur de fin et rend toute résolution tardive du chargement inerte (jeton `activeOp`) : aucun `client.run()`, aucune tentative, aucun résultat tardif. Un Stop pendant l'initialisation ou l'exécution (exercices et projets) reste pris en charge ; après annulation, une nouvelle opération fonctionne normalement. Le Runner, son protocole et son isolation ne sont pas modifiés.
- **SNT-WS-004 — position réelle du curseur Finance :** `lessons-ui.mjs` suit le curseur/la sélection réels avant tout transfert de focus (`pointerdown`/`mousedown`/`focusout`/`pointerup`/`mouseup`/`keyup`/`click`/`select`/`selectionchange`) et `case "ref"` lit la sélection vivante si la cellule a encore le focus, sinon l'instantané pris juste avant le transfert ; insertion répétée et changement de cellule conservés. `$`, Fill down/right, CSV, clavier et correcteur Finance inchangés.
- **SNT-WS-005 — indicateur de sauvegarde Python :** `input()` affiche immédiatement un texte visible cohérent (`Saving…`, `Not saved: …`, `Read-only`/`Not saved: …`) via `showInputSaveState()` ; « Saved on this device » n'apparaît qu'après confirmation réelle du flush IndexedDB. En cas d'échec déjà connu, la modification suivante affiche immédiatement « Not saved… ». Aucun changement des schémas ni des moteurs de stockage.
- **Validation :** fichier permanent `academy/tests/browser/test_sentier_v2_lot3_review.py` (14 tests, Chromium/Firefox/WebKit) avec délais contrôlés (Runner de test sur l'origine Runner existante ou attente de fetch/transaction) ; reproduction avant correction sur les trois moteurs ; suites existantes, CI au SHA final, audit d'intégrité, patch incrémental depuis `6dee55b`, logs avant/après, instance locale sur nouvelle origine loopback et rapport `SENTIER-V2-INTEGRATION-03-REVIEW-01-REPORT.md`.

---

## 13. SNT-WS-006 — isolation des sorties et statuts Python (préambule Lot 4)

**Base :** `32bbc546fa613733eae969de85032e9201eedd32` (SENTIER V2 INTEGRATION 03 REVIEW 01), branche `academy/sentier-v2`, PR brouillon #55. **Commit distinct :** `206249e12b70ca2af1774f4c5807f3e90fe7f585` (avant le Lot 4). **Périmètre :** aucune contamination tardive de `#pyConsole`, `#pyStatus`, `#pyResult` ou `#pyTests` entre exercices, projets et fichiers.

- `academy/python/ui.mjs` associe chaque lancement à un jeton `activeOp` (identité complète : activité/projet/fichier/code/révision) ; `resetOutputQueue()` vide la file de sortie du lancement précédent. `out()` et `flushOut()` vérifient `activeOp === token` et `launchStillCurrent(launch)` **avant** de toucher au DOM, y compris dans les lots `requestAnimationFrame` déjà planifiés : un callback différé d'un ancien lancement est inerte après changement d'activité, de projet ou de fichier. Les messages `stdout`/`stderr`/`packages`/`tests`/`done`/`error`/`stopped` tardifs sont ignorés de la même manière ; les statuts de l'ancien exercice ne réapparaissent pas sur le nouveau.
- **Tests permanents avant/après :** `academy/tests/browser/test_sentier_v2_lot4.py::test_snt_ws_006_python_output_and_status_never_contaminate_other_workspaces` (exercice → autre exercice, projet → autre fichier, sorties en file `requestAnimationFrame`, sorties et statut tardifs, fin de l'ancien lancement). Logs : `SENTIER-V2-INTEGRATION-04-logs/before-snt-ws-006-*.log` (échec avant : 1 échec Chromium, 2 échecs Firefox/WebKit) et `after-snt-ws-006-*.log` (vert après sur les trois moteurs). Aucun changement du Runner, du protocole, du sandbox, des CSP ni des moteurs de stockage.

## 14. Lot 4 — recherche globale locale, dates d'export, indicateur de sauvegarde, Backup et Settings

**Base du Lot 4 :** `206249e12b70ca2af1774f4c5807f3e90fe7f585` (SNT-WS-006), elle-même depuis `32bbc546fa613733eae969de85032e9201eedd32` (Review 01 du Lot 3). **Branche :** `academy/sentier-v2`, PR brouillon #55. **Périmètre :** aucune modification des moteurs d'évaluation, référentiels, politiques de preuve, schémas de stockage pédagogique, formats de sauvegarde (natifs Finance/Python/ATLAS, global v1/v2, journaux), Runners/protocole/isolation/CSP/sandbox/gates, packaging, workflows, Cloudflare, QA6, Personal Alpha ou mobile natif ; aucun nouveau module, contenu, dépendance, service payant, Lot 5, merge, tag, déploiement ou euro supplémentaire.

### 14.1 Lot A — recherche globale locale (Ctrl/⌘+K)

- **Entrée et dialogue :** bouton `#globalSearchBtn` (`data-action="global-search-open"`) dans la barre du haut ; `#globalSearch` (`hidden` par défaut) contient un dialogue `role="dialog" aria-modal="true"` (`#globalSearchTitle`), un champ combobox `#globalSearchInput` et une liste `#globalSearchResults role="listbox"`. Raccourci **Ctrl/⌘+K** global, jamais intercepté lorsque le focus est dans `.cm-editor` (CodeMirror garde son propre Ctrl+K). `Échap` ferme le dialogue et restaure le focus sur le déclencheur ; Tab/Shift+Tab reste piégé dans le dialogue ; flèches Haut/Bas déplacent la sélection (`aria-activedescendant`), Entrée ouvre le résultat sélectionné. Un clic hors du dialogue le ferme sans navigation.
- **Index construit localement à partir du contenu réellement publié :** pages principales (Today, Learn, Missions, Passport, Library, Backup, Settings, Reviews), leçons et missions Finance (`LESSONS`, `CHAPTERS`), formules finance et formules de leçons (`formulas`, `lesson.formula`), glossaire statique `ACADEMY_WORDS`, exercices Python (`pyExerciseById`, objectif et module publiés), et **ATLAS HTML/CSS uniquement si ATLAS est activé** (`atlasUI` présent : `?atlas=1` sur loopback) ; les activités JavaScript Module 2 ne sont indexées que si `todayData.atlas.jsAvailable === true` (donc `?atlas=1&atlas-js=1` **et** configuration Runner locale valide). Jamais indexés : brouillons, code ou réponses de l'apprenant, recommandations, notes, historiques, sauvegardes, solutions ou champs `starter`/`solution`/`tests` des exercices. Les résultats n'affichent que catégorie, titre et résumé publié — jamais une solution masquée.
- **Normalisation et classement :** `searchNormalize()` passe en NFD, retire les diacritiques, développe `œ`/`æ`, met en minuscules et remplace espaces/tirets/ponctuation par des espaces ; `searchCompact()` supprime les espaces. Ainsi `break even`, `break-even` et `breakeven` correspondent aux mêmes titres/contenus, `ÉVIDENCE`/`Evidence`/`evidence` aussi. Classement : correspondance exacte de titre, préfixe, sous-chaîne de titre, sous-chaîne compacte, puis tous les jetons ; pondération par type (leçon, formule, exercice Python, ATLAS, JavaScript, mission, glossaire, page), égalité alphabétique stable ; limite d'affichage de 30 résultats avec compteur réel.
- **États utiles :** requête vide = mode d'emploi et exemples cliquables (`data-action="search-example"` : CAC, break-even, percentages, Python variables, Evidence), aucune invention de résultat ; aucun résultat = message « No matching content » ; état d'indexation « Preparing the local index… » tant que la lecture locale n'est pas terminée (ATLAS attend `refreshTodayData()` avant de construire l'index).
- **Destinations précises :** page via `go(route)` ; leçon/mission via `registry.click("l-lesson-…")` ; formule via Library onglet Formulas, filtre `#search` renseigné et `details[data-index]`/`details[data-lesson]` ouvert et focalisé ; mot du glossaire via Library onglet Academy words, ligne `tr[data-academy-word]` marquée `.search-hit` et focalisée ; exercice Python via `py-open-<id>` ; activité ATLAS via `atlas-open-<id>` (après `atlasUI.whenReady()`); activité JavaScript via `atlas-js-open-activity:<id>` (après vérification de disponibilité). Aucune destination morte en mode normal : les éléments ATLAS n'existent pas dans l'index hors activation.
- **Accessibilité/responsive :** `role="combobox"`, `aria-expanded`, `aria-controls`, `aria-autocomplete="list"`, `aria-describedby`, `#globalSearchStatus role="status" aria-live="polite"`, résultats `role="option"`/`aria-selected`, focus visible, bouton de fermeture nommé. Sur ≤1100 px le bouton devient icône 38 px, libellé et `kbd` masqués ; dialogue `width:min(680px,100%)`, hauteur maximale avec défilement interne ; testé 320/360/375/390/768/900/1440 px, basse hauteur 320×480, contrastes AA clair/sombre.

### 14.2 Lot B — dates de dernier téléchargement d'export (métadonnées locales additives)

- **Clé et schéma séparés :** `skilltrail.academy.device.lastExport` contient `{schema:"skilltrail.academy.device-export-dates", version:1, downloads:{...}}`. Clés de portée : `globalV2`, `globalV1`, `financeNative`, `pythonNative`, `atlasNative`. Ces métadonnées ne sont **jamais** incluses dans les sauvegardes natives/globales v1/v2 ni dans les préférences sauvegardées ; elles ne sont pas des données pédagogiques et ne sont pas transmises aux laboratoires.
- **Moment de l'enregistrement :** `recordExportDownload(scope)` n'est appelé qu'après préparation/validation complète et après l'initiation effective du téléchargement (`downloadText(...)` ou téléchargement natif effectif : `URL.createObjectURL`/`link.click()` sans exception). Un échec avant initiation (préparation, limites, stockage bloqué, `URL.createObjectURL` en erreur) n'enregistre aucune date. Un export natif Finance/Python/ATLAS passe par l'action native ou par le callback `onNativeExportInitiated(scope)` du shell ; les exports globaux enregistrent `globalV2`/`globalV1` après le téléchargement. Un import n'est jamais compté comme export.
- **Libellé honnête :** l'interface parle toujours de **« Last backup download initiated »** / date d'initiation du téléchargement ; elle ne prétend jamais que le fichier a été écrit sur disque, ni où, ni qu'il existe encore. La date enregistrée est l'heure ISO du jour de l'initiation, affichée en UTC (`formatExportDate`) ; aucune date n'est inventée pour un export non enregistré. Les modifications ultérieures ne sont pas dans l'ancien fichier.
- **Portées et complétude :** `globalV2` = sauvegarde globale complète (Finance, Python, ATLAS, préférences) ; `globalV1` = compatibilité QA6 (Finance, Python, préférences, **sans ATLAS**) ; `financeNative`, `pythonNative`, `atlasNative` = exports natifs partiels. `globalCompleteExportEntry()` ne considère `globalV2` comme complet que lorsque ATLAS est actif ; en mode normal (`?atlas=1` absent, ATLAS indisponible), la dernière date `globalV1` (ou `globalV2` historique) est le seul export global complet pour ce mode. **Quand ATLAS est actif, `globalV1` n'est jamais présenté comme complet** : l'interface indique explicitement qu'il exclut ATLAS et qu'aucune sauvegarde complète incluant ATLAS n'est enregistrée. Un export natif partiel n'efface ni ne réinitialise le rappel global.
- **Rappel discret 7 jours :** `backupReminderInfo()` ne se déclenche que si la dernière sauvegarde globale complète pour la portée a au moins 7 jours (`floor(âge en jours) >= 7`), ou, en mode ATLAS avec seulement un ancien `globalV1`, rappelle que ce dernier exclut ATLAS (au moins 7 jours). Il est affiché sur la page Backup (`#backupAgeReminder`) et sur Today uniquement en état `returning` (`#todayBackupReminder`, avec bouton Open Backup) ; jamais sur une première visite, jamais pour une sauvegarde récente, jamais pour un export partiel récent.
- **Cas dégradés :** absence = « not recorded on this device », « No complete global backup download is recorded… » ; date invalide ou dans le futur (> maintenant + 5 min) = ligne `data-export-invalid` « invalid »/« future » ignorée, jamais utilisée pour le rappel ; JSON/schéma malformé = `#lastBackupMetaProblem` explicite, aucune date ni rappel ; stockage illisible = problème explicite ; écriture de métadonnées impossible après un téléchargement réussi = le statut et `#exportMetaWriteError` disent que la date n'a pas pu être enregistrée (aucun faux succès de date) ; rechargement = les dates valides persistent en `localStorage` local ; onglet lecture seule = export global v2 refusé proprement, exports autorisés et métadonnées sujettes à la même écriture locale. Aucune migration ni écriture dans les anciennes clés `skilltrail.academy.prefs.*`.

### 14.3 Lot C — indicateur global de sauvegarde cliquable

- **Chip :** `#saveIndicator` (`data-save-state`, `aria-haspopup="true"`, `aria-expanded`, `aria-controls="saveIndicatorPanel"`, `aria-label` complet ; libellé long `.save-full`, court `.save-short` sur mobile ; région dynamique distincte `#saveIndicatorLive role="status" aria-live="polite"`). États : `loading` (« Loading… »), `saved` (« Saved on this device »), `saving` (« Saving… »), `notsaved` (« Not saved »), `readonly` (« Read-only »), `storage-error` (« Storage error »). Agrégation `globalSaveStatus()` : priorité au pire état réel parmi les moteurs actifs (`storage-error` > `notsaved` > `readonly` > `loading` > `saving` > `saved`) ; ATLAS hors activation est `not-enabled` et n'est pas compté comme sauvegardé.
- **Signaux réels :** Finance (`store` ouvert, verrou `tabWritable`, `store.blocked()`, `store.unreadable()`, message de blocage réel) ; Python (`pythonUI.saveStatus()` : `loading` tant que le stockage n'est pas ouvert, `saving` pendant l'écriture/timer/brouillon en attente, `notsaved` sur erreur d'écriture, `readonly` sur lecture seule, `storage-error` sur stockage illisible/erreur d'ouverture, `saved` seulement après confirmation) ; ATLAS (`atlasUI.saveStatus()` = `statusInfo()` réel, `saving`/`notsaved`/`readonly`/`storage-error`/`saved`).
- **Panneau :** clic sur le chip ouvre `#saveIndicatorPanel` (hors `main`, ne déclenche aucun rendu destructif de l'espace de travail) avec le résumé, le détail des moteurs actifs, un rappel de la distinction sauvegarde locale / téléchargement de fichier, le résumé **Last backup download initiated** et les actions de récupération/export existantes (`Open Backup`, `Export Finance now`, `Export Python now`, `Export ATLAS now` si actif, et `Resume saving here` si le bandeau de reprise est présent). Fermeture par Échap (focus rendu au chip), clic extérieur ou bouton Close. L'indicateur est mis à jour sans lecture coûteuse répétée (microtâche coalescée, observation des mutations DOM et événements), et **n'écrit le DOM que si la valeur change** (correction WebKit : un clic sur le chip pendant la sauvegarde n'est plus annulé par un remplacement de texte sous le pointeur).
- **Choix vérifiés :** jamais « Saved on this device » pendant `loading`, `saving`, une écriture non confirmée, une erreur ou une indisponibilité ; un second onglet lecture seule n'affiche jamais `saved` ; un échec d'écriture Python/Finance ou un stockage illisible produit `Not saved`/`Storage error` avec le détail réel ; les actions de reprise/export sont préservées.

### 14.4 Lot D — page Backup (états et parcours)

- **Prévisualisation avant écriture :** `#globalImportFile` conserve le fichier choisi ; `globalImport` porte le fichier réel et l'aperçu est reconstruit depuis l'état, pas depuis le DOM. `#globalPreviewBox` porte `data-preview-state="confirm"` et distingue explicitement **To add**, **Already here (skipped)** (doublons) et **Conflicts (your current version is kept)** ; il indique « Nothing has been written yet » avant toute écriture. Un fichier invalide produit `#globalPreviewError[data-preview-state="invalid"]` avec l'étiquette **Invalid file**, « Nothing imported » et le motif réel, sans écriture.
- **Sauvegarde préalable optionnelle :** l'aperçu propose `Back up my current work first` (`data-action="backup-export-before-import"`) qui lance l'export global réel (v2 si ATLAS actif, sinon v1 de compatibilité), enregistre sa date de portée, puis restitue l'aperçu et le fichier choisi (`restoreGlobalImportFileInput()` via `DataTransfer`) sans perdre la sélection ; les boutons Import/Cancel restent utilisables.
- **Résultats :** `#globalOutcome` expose `data-outcome-state` et une étiquette réelle : **Complete** (import complet), **Incomplete** (import partiel avec résultats par section et journal de reprise), **Failed** ou **Notice** (abandon de l'avis de reprise) ; les résultats de section restent ceux du moteur existant. Un import interrompu conserve le journal lié au SHA-256 : sélectionner le même fichier reprend (`Resuming the interrupted import`), un autre fichier est refusé sans remplacer l'avis ; l'abandon explicite reste disponible (`Abandon recovery notice`). Aucune écriture silencieuse, aucun écrasement de conflit, aucune fusion de moteurs, aucun changement des formats v1/v2 ou des journaux.
- **Rappel et exports :** la page affiche `#lastBackupPanel` (dates par portée, limites et rappel 7 jours) ; les exports avancés Finance/Python/ATLAS natifs et l'export global v1 de compatibilité restent accessibles (le bouton primaire v1 normal reste `Export all my Skilltrail data (global v1 compatibility — ATLAS unavailable)`, et v2 en mode ATLAS actif), sans doubler l'action primaire orange. Le panneau `#lastBackupPanel` indique explicitement qu'une date est une initiation de téléchargement et non une preuve d'écriture disque. Les anciens libellés et sélecteurs attendus par les suites (`#backupStatus`, `#globalOutcome`, `#globalPreviewError`, `global-export-v1`, etc.) sont conservés.

### 14.5 Lot E — Settings (préférences locales additives)

- **Thème System vivant :** Light/Dark continuent d'utiliser uniquement l'ancienne clé `skilltrail.academy.prefs.theme` (`light`/`dark`) et se restaurent au rechargement ; `#settings-theme-system` écrit uniquement la nouvelle clé locale `skilltrail.academy.device.themeMode = "system"` et **ne modifie ni ne supprime l'ancienne clé**. En mode System, `effectiveThemeDark()` suit `prefers-color-scheme` et un écouteur média met à jour le rendu en direct sans rechargement ni écriture ; `theme-init.js` applique le mode System avant le premier rendu au rechargement. Le bouton lune existant reste un basculement explicite Light/Dark qui efface la clé device et écrit l'ancienne clé. Le mot `system` n'est jamais écrit dans l'ancienne clé.
- **Animations réduites :** `#settings-reduce-motion` écrit `skilltrail.academy.device.reduceMotion = "reduced"` (ou retire la clé) ; `data-motion="reduced"` sur `<html>` désactive transitions/animations CSS (`transition:none!important;animation:none!important`). Le réglage système `prefers-reduced-motion` reste respecté par la règle CSS dédiée. Aucune écriture dans les préférences sauvegardées.
- **Taille du code :** curseur `#settings-code-size` borné 12–20 px (`step=1`), affichage `#settings-code-size-value`, stockage `skilltrail.academy.device.codeSize` ; applique `--code-size` racine utilisé par les éditeurs Python, ATLAS HTML/CSS et JavaScript (et CodeMirror), valeur par défaut 14 px, valeurs invalides (hors 12–20, non entières, texte) ignorées et repliées à 14 px ; `theme-init.js` restaure la valeur valide avant le premier rendu.
- **Retour à la ligne :** `#settings-code-wrap` écrit `skilltrail.academy.device.codeWrap = "on"` (ou retire la clé) ; `data-code-wrap="on"` applique `white-space: pre-wrap; overflow-wrap:anywhere` aux éditeurs de code réels (`#pyCode`, `.atlas-code`, `#atlasJsCode`, `.cm-host .cm-content/.cm-line`). Le code enregistré n'est jamais modifié par l'affichage.
- **Préférence CodeMirror historique :** `#pyEditorPref` conserve `skilltrail.academy.prefs.pyeditor = "codemirror"` et son effacement, sans nouvelle clé. Le tableau des raccourcis reflète les actions réelles (Ctrl/⌘+K global sauf CodeMirror, Ctrl/⌘+Entrée, Tab/Shift+Tab, Échap puis Tab, flèches/Tab/Entrée tableur, Ctrl/⌘+D/R, Ctrl/⌘+F CodeMirror, Échap global) ; aucun `select` n'est ajouté dans Settings et aucun contrôle non fonctionnel n'est affiché.
- **Clés additives et sauvegardes :** toutes les nouvelles clés sont sous `skilltrail.academy.device.*` et restent hors des formats de sauvegarde et des préférences historiques ; aucune écriture silencieuse dans `skilltrail.academy.prefs.*`. Détail, tableau des clés, compatibilité, limites et rollback : `academy/DEVICE-PREFERENCES.md`.

### 14.6 Validation du Lot 4 et limites

- Tests permanents ajoutés dans `academy/tests/browser/test_sentier_v2_lot4.py` : SNT-WS-006 (1 test) + Lot A recherche/normalisation/classement/destinations/gates ATLAS et JS/exclusion des données privées et solutions (4 tests), Lot B métadonnées d'export/portées/rappel 7 jours/invalide-futur-illisible-non inscriptible/échec avant initiation (2 tests), Lot C états chargement/sauvegardé/saving/notsaved/lecture seule/erreur stockage, panneau, actions de reprise (2 tests), Lot D fichier invalide/aperçu/sauvegarde préalable/Complete/Incomplete/reprise même fichier/abandon visible (1 test), Lot E thème System vivant/code size/animations/wrap/CodeMirror réel/Ctrl+K non intercepté/exclusion des sauvegardes (2 tests), responsive 320–1440/basse hauteur/contrastes AA/labels et rôles (1 test) — 12 tests exécutés sur Chromium, Firefox et WebKit. Les fichiers `academy/sentier-v2.test.mjs` et les suites existantes restent verts ; logs, captures, matrice de fonctionnalités et rapport : `SENTIER-V2-INTEGRATION-04-logs/` et `SENTIER-V2-INTEGRATION-04-REPORT.md` (livrables de la mission).
- **Limites documentées :** la recherche est locale et se reconstruit à l'ouverture (pas de service, pas de réseau) ; l'index ne contient que du contenu publié et n'est pas un moteur de recherche plein texte sur les données personnelles. La date d'export est une initiation de téléchargement, pas une preuve de persistance disque ; un stockage indisponible/non inscriptible l'explique explicitement. Les rappels 7 jours sont discrets et ne bloquent aucune action. Les tests Playwright WebKit ne remplacent pas Safari physique ; aucun lecteur d'écran réel n'est testé (CP-006 inchangé). Aucune donnée personnelle, aucun secret, aucun euro supplémentaire.

---

## 15. Review 01 du Lot 4 — correctifs SNT-L4-001 à SNT-L4-004

**Base :** `3688e50bd1a7f5232c73a9afafb49da694473fd2` (SENTIER V2 INTEGRATION 04). **Branche :** `academy/sentier-v2`, PR brouillon #55. **Périmètre :** correctifs ciblés des quatre anomalies de revue indépendante, sans changement des moteurs, référentiels, politiques pédagogiques, formats de sauvegarde, Runners, CSP, gates, packaging, workflows, Cloudflare, mobile, QA6 ou Personal Alpha ; 0 € supplémentaire.

- **SNT-L4-001 — aide pédagogique des formules depuis la recherche :** `activateSearchResult()` n'ouvre plus un `details` de formule par `open = true` ; il déclenche le clic sur le `summary` historique lorsqu'il est fermé, ce qui réutilise exactement la politique existante d'enregistrement d'aide (`definition`, référence liée à la tentative ouverte ou exposition) et conserve le focus/scroll sur la formule. Une recherche sans sélection n'enregistre rien ; une même formule réouverte depuis la recherche ne crée pas de doublon injustifié ; une tentative ouverte réussie après consultation reste « Solved with a reference » et jamais autonome.
- **SNT-L4-002 — honnêteté de l'indicateur global Finance :** `financeHasUnsavedDrafts()` détecte les réponses CAC, recommandations (`drafts.pro.note` différent de la note enregistrée) et brouillons de leçons/tableur/missions/trimestres conservés uniquement en mémoire (`lessonsUI.hasUnsavedDrafts()`, formulaires `missionNote`, `quarterMonth`, `quarterDebrief`, `drafts[slot]` y compris cellules tableur). L'indicateur affiche `Not saved` tant que ces données ne sont pas réellement persistées, puis `Saved on this device` après soumission/enregistrement confirmé ; une erreur de validation conserve `Not saved`, un changement de page conserve l'état mémoire réel, un rechargement repart de l'état confirmé. Les états absents/inconnus des moteurs Python/ATLAS passent par `interpretEngineSaveStatus()` et ne sont jamais interprétés comme `saved`.
- **SNT-L4-003 — portée réelle des téléchargements :** les exports globaux v1/v2 et natifs continuent d'être produits pour la récupération, y compris en lecture seule ou en situation dégradée, avec les formats historiques inchangés. Les métadonnées locales additives `quality`/`confirmed` distinguent téléchargement initié, portée du fichier et sauvegarde complète confirmée dans le périmètre annoncé ; les brouillons Finance en mémoire, l'onglet lecture seule, le stockage bloqué/illisible ou Python/ATLAS non confirmé produisent `complete: false` avec raisons affichées, statut sans « Global backup complete », aucun rappel basé sur ce téléchargement partiel et préservation du dernier `confirmed` complet (le rappel 7 jours n'est pas réinitialisé).
- **SNT-L4-004 — import de thème et mode System :** `applyImportedThemePreference()` remplace `setTheme(..., true)` dans l'import global et l'import Finance historique : la préférence Light/Dark importée est enregistrée dans l'ancienne clé, mais un `skilltrail.academy.device.themeMode === "system"` local n'est jamais effacé ; le rendu reste piloté par le thème système (changement live et rechargement) et le choix historique reste stocké pour un basculement explicite ultérieur.
- **Tests permanents :** `academy/tests/browser/test_sentier_v2_lot4_review.py` (4 tests) échoue 4/4 avant correction sur Chromium, passe 3 moteurs après correction ; non-régressions ciblées `test_sentier_v2_lot4.py`, `test_sentier_v2.py`, `test_backup.py`, `test_global_v2.py`, `test_lessons.py`, Node 374/374. Détails et logs : `SENTIER-V2-INTEGRATION-04-REVIEW-01-REPORT.md` et `SENTIER-V2-INTEGRATION-04-REVIEW-01-logs/`.

---

## 16. Intégration 05 — réserve SNT-L4-005 et candidat final d'acceptation

**Base :** `e1ccddfc6d97f38004cde1da2ae1601bf4232eef` (Review 01 du Lot 4), branche `academy/sentier-v2`, PR brouillon #55. Aucune nouvelle fonctionnalité ; consolidation et comblement de la réserve ciblée uniquement.

- **SNT-L4-005 — dates d'export historiques de complétude inconnue :** `readExportMetadata()` ne déduit plus une confirmation de complétude de l'absence de `quality`/`confirmed` ; `completeScopes` ne retient que `confirmed[scope]` ou une `quality[scope].complete === true` explicite. `recordExportDownload()` ne recopie plus les anciennes dates dans `confirmed`. Les anciennes dates restent conservées et affichées (`data-export-quality="unknown"`, « Completeness unknown — this older date is kept but it is not counted as a confirmed complete backup »), n'alimentent ni le résumé complet ni le rappel 7 jours (y compris en mode ATLAS actif), et ne sont pas promues lors d'un export natif ultérieur. Les véritables confirmations existantes et les formats de sauvegarde sont préservés. Fixtures historiques du test Lot 4 mises à jour avec une vraie confirmation pour tester ce scénario (aucune assertion affaiblie) ; nouveau test permanent `test_integration05_snt_l4_005_legacy_download_dates_are_unknown_not_confirmed`.
- **Recommandations et brouillons de mission — limites honnêtes :** les modifications non enregistrées d'une recommandation de mission (`missionDrafts`) et d'une recommandation CAC (`drafts.pro.note`) sont conservées en mémoire pendant la navigation dans l'onglet (elles ne disparaissent plus silencieusement au changement d'écran) ; elles restent perdues au rechargement/fermeture, désormais annoncé explicitement (`#missionDraftNotice`, `#recommendationDraftNotice`) et reflété par l'indicateur `Not saved`. Seul l'enregistrement explicite (`Save my recommendation`, `Save recommendation`) persiste dans les notes et sauvegardes existantes ; aucun nouveau stockage ni schéma. Tests permanents `test_integration05_mission_recommendation_survives_navigation_and_states_reload_limit` et `test_integration05_cac_recommendation_survives_navigation_and_states_reload_limit`.
- **Matrice finale SNT-01 à SNT-16, écarts visuels, dossier de préparation release/QA et rollback :** voir `SENTIER-V2-INTEGRATION-05-REPORT.md`, `academy/RELEASE-PREP-SENTIER-V2.md` et `SENTIER-V2-INTEGRATION-05-logs/`. SNT-16 (vrai débutant), lecteur d'écran réel (CP-006), Safari/mobile physiques restent **NON TESTÉS**.
